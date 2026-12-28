import XCTest

// Uygulamayı simülatörde ilk kez açan bir ebeveyn gibi kullanır.
final class PitirfamTest: XCTestCase {
    let app = XCUIApplication()
    override func setUp() { continueAfterFailure = true; try? FileManager.default.createDirectory(atPath: "/tmp/pf", withIntermediateDirectories: true); app.launchArguments += ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"] }
    func shot(_ n: String) { try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "/tmp/pf/\(n).png")) }
    func el(_ t: String) -> XCUIElement { app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", t)).firstMatch }
    func btn(_ t: String) -> XCUIElement { app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", t)).firstMatch }

    func testIlkKullanim() {
        app.launch()
        let ad = app.webViews.textFields["Adın"].firstMatch
        XCTAssertTrue(ad.waitForExistence(timeout: 60), "karşılama ekranı"); sleep(1); shot("1-karsilama")
        ad.tap(); ad.typeText("Ayse\n")
        let es = app.webViews.textFields["Eşinin adı (varsa)"].firstMatch; es.tap(); es.typeText("Mert"); shot("2-klavye")
        let git = btn("Başla"); if !git.isHittable { app.webViews.firstMatch.swipeUp() }; git.tap()
        XCTAssertTrue(btn("Örnekle dene").waitForExistence(timeout: 10), "ana ekran"); shot("3-ana")
        btn("Örnekle dene").tap()
        XCTAssertTrue(btn("3 kalemi ekle").waitForExistence(timeout: 10), "mesaj üç kaleme ayrıldı"); shot("4-yakala"); btn("3 kalemi ekle").tap()
        XCTAssertTrue(btn("Haber ver").waitForExistence(timeout: 10), "bildirim sorusu"); btn("Haber ver").tap()
        let izin = XCUIApplication(bundleIdentifier: "com.apple.springboard").alerts.buttons.element(boundBy: 1)
        if izin.waitForExistence(timeout: 10) { izin.tap() }
        sleep(2); XCTAssertTrue(el("Müze gezimiz").waitForExistence(timeout: 10), "plan ana ekranda"); shot("5-planli")
        btn("Aile").tap(); sleep(1); shot("6-aile")
        XCTAssertTrue(el("Pitirfam 1.0.0").waitForExistence(timeout: 5)); XCTAssertFalse(el("1.0.0 (!)").exists, "şifreleme kitaplığı kullanılabiliyor")
        XCTAssertTrue(btn("Sıradaki bildirimler").exists, "bildirimler açık")
        app.terminate(); app.launch(); XCTAssertTrue(el("Müze gezimiz").waitForExistence(timeout: 40), "kapatıp açınca duruyor")
        btn("Yaz, yapıştır").tap(); let k = app.webViews.textViews.firstMatch; XCTAssertTrue(k.waitForExistence(timeout: 10)); k.tap(); k.typeText("Yarin 16:30 Deniz dis hekimi"); sleep(1); shot("7-klavye-yakala")
        XCTAssertTrue(btn("Ekle").firstMatch.isHittable, "klavye açıkken ekle düğmesi görünüyor")
    }

    // WhatsApp'tan “Paylaş › Pitirfam” ile gelen ekran görüntüsü
    func testGorselPaylas() {
        app.launchEnvironment["PF_GORSEL"] = "/tmp/pf-mesaj.png"; app.launch(); sleep(2)
        if app.webViews.textFields["Adın"].firstMatch.waitForExistence(timeout: 20) { let a = app.webViews.textFields["Adın"].firstMatch; a.tap(); a.typeText("Ayse\n"); app.webViews.firstMatch.swipeUp(); btn("Başla").tap(); app.terminate(); app.launch() }
        XCTAssertTrue(el("Bulduklarım").waitForExistence(timeout: 60), "görüntüden plan çıktı"); sleep(1); shot("8-gorsel"); XCTAssertTrue(btn("kalemi ekle").exists)
    }
}
