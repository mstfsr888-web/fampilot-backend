import SwiftUI
import Capacitor

@main
struct PitirfamApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            CapacitorView()
                .ignoresSafeArea(.container)   // klavye alanı hariç: ekran klavyenin üstünde kalacak kadar küçülür
                .onOpenURL { url in _ = SceneDelegateProxy.shared.handle(openURL: url) }
                #if DEBUG
                .task {   // yalnızca sınama: paylaşılan bir görüntüyü taklit eder
                    guard let y = ProcessInfo.processInfo.environment["PF_GORSEL"], let d = try? Data(contentsOf: URL(fileURLWithPath: y)) else { return }
                    let u = FileManager.default.temporaryDirectory.appendingPathComponent("mesaj.png"); try? d.write(to: u)
                    try? await Task.sleep(nanoseconds: 4_000_000_000); _ = SceneDelegateProxy.shared.handle(openURL: u)
                }
                #endif
        }
    }
}
