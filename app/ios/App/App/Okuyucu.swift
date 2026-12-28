import Capacitor
import UIKit

// JavaScript tarafının kullandığı köprü: yazı okuma, pano ve dosya paylaşma
@objc(Okuyucu)
public class Okuyucu: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "Okuyucu"
    public let jsName = "Okuyucu"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "oku", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pano", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "dosyaPaylas", returnType: CAPPluginReturnPromise)
    ]

    @objc func oku(_ call: CAPPluginCall) {
        let dil = call.getString("dil") ?? "tr", yol = call.getString("yol"), b64 = call.getString("veri")
        DispatchQueue.global(qos: .userInitiated).async {
            var veri: Data?
            if let yol, let u = URL(string: yol), u.isFileURL {
                let izin = u.startAccessingSecurityScopedResource(); veri = try? Data(contentsOf: u); if izin { u.stopAccessingSecurityScopedResource() }
                if u.path.contains("/Inbox/") { try? FileManager.default.removeItem(at: u) }   // paylaşılan kopya telefonda kalmasın
            } else if let b64 { veri = Data(base64Encoded: b64) }
            guard let veri, veri.count < 40_000_000 else { call.reject("okunamadi"); return }
            do {
                let s = try Okuma.yazi(veri, dil: dil)
                call.resolve(["satirlar": s.map { ["t": $0.t, "x": $0.x, "y": $0.y, "w": $0.w, "h": $0.h] as [String: Any] }])
            } catch { call.reject("okunamadi", nil, error) }
        }
    }

    @objc func pano(_ call: CAPPluginCall) {
        DispatchQueue.main.async { call.resolve(["metin": UIPasteboard.general.string ?? ""]) }
    }

    @objc func dosyaPaylas(_ call: CAPPluginCall) {
        guard let ad = call.getString("ad"), let metin = call.getString("metin") else { call.reject("eksik"); return }
        let u = FileManager.default.temporaryDirectory.appendingPathComponent(ad)
        do { try metin.write(to: u, atomically: true, encoding: .utf8) } catch { call.reject("yazilamadi", nil, error); return }
        DispatchQueue.main.async {
            guard let vc = self.bridge?.viewController else { call.reject("ekran yok"); return }
            let a = UIActivityViewController(activityItems: [u], applicationActivities: nil)
            a.popoverPresentationController?.sourceView = vc.view
            a.popoverPresentationController?.sourceRect = CGRect(x: vc.view.bounds.midX, y: vc.view.bounds.maxY - 40, width: 1, height: 1)
            vc.present(a, animated: true) { call.resolve() }
        }
    }
}
