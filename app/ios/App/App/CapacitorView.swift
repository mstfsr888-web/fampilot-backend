import SwiftUI
import Capacitor

// Uygulamaya özgü yazı okuma eklentisini köprüye tanıtır.
final class AnaEkran: CAPBridgeViewController {
    override func capacitorDidLoad() { bridge?.registerPluginInstance(Okuyucu()) }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController { AnaEkran() }
    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
