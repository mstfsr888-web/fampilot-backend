import AVFoundation
import Capacitor
import Speech
import UIKit

// Konuşmayı yazıya çevirir. Telefon dili kendi çözebiliyorsa ses telefondan çıkmaz.
// Çözemiyorsa Apple'ın sunucusu gerekir; bu yalnızca kullanıcı uygulamada kabul ettiyse (ag: true) çalışır.
@objc(Ses)
public class Ses: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "Ses"
    public let jsName = "Ses"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "durum", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "basla", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "bitir", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "vazgec", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "ayarlar", returnType: CAPPluginReturnPromise)
    ]

    // Aşağıdakilere yalnızca ana iş parçacığından dokunulur. no her oturumda artar; eski oturumdan geç gelen cevap atılır.
    private var no = 0, motor: AVAudioEngine?, istek: SFSpeechAudioBufferRecognitionRequest?, gorev: SFSpeechRecognitionTask?, tanici: SFSpeechRecognizer?

    override public func load() {
        let m = NotificationCenter.default
        m.addObserver(self, selector: #selector(kesildi), name: UIApplication.didEnterBackgroundNotification, object: nil)
        m.addObserver(self, selector: #selector(kesildi), name: AVAudioSession.interruptionNotification, object: nil)  // telefon çaldı
        m.addObserver(self, selector: #selector(degisti), name: .AVAudioEngineConfigurationChange, object: nil)        // kulaklık takıldı, çıktı
    }

    @objc private func kesildi() { DispatchQueue.main.async { self.durdur() } }
    @objc private func degisti() { DispatchQueue.main.async { if self.motor?.isRunning == false { self.durdur() } } }  // motor durmadıysa dinleme sürer

    private func bul(_ call: CAPPluginCall) -> SFSpeechRecognizer? {
        let l = [call.getString("dil"), call.getString("yedek")].compactMap { $0 }.compactMap { SFSpeechRecognizer(locale: Locale(identifier: $0)) }
        return l.first { $0.supportsOnDeviceRecognition } ?? l.first
    }

    @objc func durum(_ call: CAPPluginCall) {
        DispatchQueue.main.async { let t = self.bul(call); call.resolve(["var": t != nil, "telefonda": t?.supportsOnDeviceRecognition ?? false]) }
    }

    @objc func basla(_ call: CAPPluginCall) {
        SFSpeechRecognizer.requestAuthorization { s in
            guard s == .authorized else { call.reject("izin", "izin"); return }
            AVAudioSession.sharedInstance().requestRecordPermission { tamam in
                DispatchQueue.main.async { if tamam { self.dinle(call) } else { call.reject("izin", "izin") } }
            }
        }
    }

    private func dinle(_ call: CAPPluginCall) {
        kapat()
        guard let t = bul(call) else { call.reject("yok", "yok"); return }
        let telefonda = t.supportsOnDeviceRecognition
        guard telefonda || call.getBool("ag", false) else { call.reject("onay", "onay"); return }
        guard telefonda || t.isAvailable else { call.reject("ag", "ag"); return }
        let r = SFSpeechAudioBufferRecognitionRequest()
        r.shouldReportPartialResults = true; r.taskHint = .dictation; r.addsPunctuation = true; r.requiresOnDeviceRecognition = telefonda
        if telefonda { r.contextualStrings = call.getArray("ipucu", String.self) ?? [] }   // aile adları; sunucuya gidecekse eklenmez
        do {
            let s = AVAudioSession.sharedInstance()
            try s.setCategory(.record, mode: .measurement, options: .duckOthers)
            try s.setActive(true, options: .notifyOthersOnDeactivation)
            let m = AVAudioEngine(); motor = m
            let bicim = m.inputNode.outputFormat(forBus: 0)
            guard bicim.sampleRate > 0, bicim.channelCount > 0 else { kapat(); call.reject("mikrofon", "mikrofon"); return }
            m.inputNode.installTap(onBus: 0, bufferSize: 1024, format: bicim) { b, _ in r.append(b) }
            m.prepare(); try m.start()
        } catch { kapat(); call.reject("mikrofon", "mikrofon", error); return }
        no += 1; let n = no; istek = r; tanici = t
        gorev = t.recognitionTask(with: r) { [weak self] sonuc, hata in
            DispatchQueue.main.async {
                guard let self, self.no == n else { return }
                if let sonuc { self.notifyListeners("ses", data: ["no": n, "metin": sonuc.bestTranscription.formattedString, "kesit": sonuc.speechRecognitionMetadata != nil]) }
                if let hata = hata as NSError? { self.sonlandir("\(hata.domain) \(hata.code)") } else if sonuc?.isFinal == true { self.sonlandir(nil) }
            }
        }
        call.resolve(["no": n, "telefonda": telefonda])
    }

    // Mikrofonu kapatır, son kelimeler için kısa süre bekler
    private func durdur() {
        guard let m = motor else { return }
        m.inputNode.removeTap(onBus: 0); m.stop(); motor = nil; istek?.endAudio(); let n = no
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { if self.no == n { self.sonlandir(nil) } }
    }

    private func sonlandir(_ hata: String?) {
        let n = no; no += 1; kapat(); notifyListeners("ses", data: ["no": n, "bitti": true, "hata": hata ?? ""])
    }

    private func kapat() {
        let acikti = motor != nil || istek != nil
        if let m = motor { m.inputNode.removeTap(onBus: 0); m.stop() }
        gorev?.cancel(); motor = nil; istek = nil; gorev = nil; tanici = nil
        if acikti { try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation) }
    }

    @objc func bitir(_ call: CAPPluginCall) { DispatchQueue.main.async { self.durdur(); call.resolve() } }
    @objc func vazgec(_ call: CAPPluginCall) { DispatchQueue.main.async { self.no += 1; self.kapat(); call.resolve() } }
    @objc func ayarlar(_ call: CAPPluginCall) {
        DispatchQueue.main.async { if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) }; call.resolve() }
    }
}
