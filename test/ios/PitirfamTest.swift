import XCTest

// Uygulamayı simülatörde ilk kez açan bir ebeveyn gibi kullanır.
final class PitirfamTest: XCTestCase {
    let app = XCUIApplication()
    override func setUp() { continueAfterFailure = true; try? FileManager.default.createDirectory(atPath: "/tmp/pf", withIntermediateDirectories: true); app.launchArguments += ["-AppleLanguages", "(tr)", "-AppleLocale", "tr_TR"] }
    func shot(_ n: String) { try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "/tmp/pf/\(n).png")) }
    func el(_ t: String) -> XCUIElement { app.webViews.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", t)).firstMatch }
    func btn(_ t: String) -> XCUIElement { app.webViews.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", t)).firstMatch }

    func testA_IlkKullanim() {
        app.launch()
        let ad = app.webViews.textFields["Adın"].firstMatch
        XCTAssertTrue(ad.waitForExistence(timeout: 60), "karşılama ekranı"); sleep(3); shot("1-karsilama")
        ad.tap(); ad.typeText("Ayse\n"); sleep(1)   // klavyedeki “ileri” eşin adına geçmeli
        let es = app.webViews.textFields["Eşinin adı (varsa)"].firstMatch; XCTAssertTrue(es.exists, "karşılama erken bitmedi"); es.typeText("Mert\n"); sleep(1)
        app.webViews.textFields["Çocuğun adı"].firstMatch.typeText("Deniz\n"); sleep(1); shot("2-klavye"); XCTAssertTrue(btn("Deniz").exists, "çocuk eklendi")
        app.webViews.staticTexts["Çocukların"].firstMatch.tap(); sleep(1); let git = btn("Başla"); if !git.isHittable { app.webViews.firstMatch.swipeUp(); sleep(1) }; git.tap()
        XCTAssertTrue(btn("Örnekle dene").waitForExistence(timeout: 10), "ana ekran"); shot("3-ana")
        btn("Örnekle dene").tap()
        XCTAssertTrue(btn("3 kalemi ekle").waitForExistence(timeout: 10), "mesaj üç kaleme ayrıldı"); shot("4-yakala"); btn("3 kalemi ekle").tap()
        XCTAssertTrue(btn("Haber ver").waitForExistence(timeout: 10), "bildirim sorusu"); btn("Haber ver").tap()
        let izin = XCUIApplication(bundleIdentifier: "com.apple.springboard").alerts.buttons.element(boundBy: 1)   // İzin Ver
        if izin.waitForExistence(timeout: 10) { izin.tap() }
        sleep(2); XCTAssertTrue(el("Müze gezimiz").waitForExistence(timeout: 10), "plan ana ekranda"); shot("5-planli")
        btn("Aile").tap(); sleep(1); shot("6-aile")
        XCTAssertTrue(el("Pitirfam 1.0.0").waitForExistence(timeout: 5)); XCTAssertFalse(el("1.0.0 (!)").exists, "şifreleme kitaplığı kullanılabiliyor")
        XCTAssertTrue(btn("Sıradaki bildirimler").exists, "bildirimler açık")
        app.terminate(); app.launch(); XCTAssertTrue(el("Müze gezimiz").waitForExistence(timeout: 40), "kapatıp açınca duruyor")
        btn("Yaz, yapıştır").tap(); let k = app.webViews.textViews.firstMatch; XCTAssertTrue(k.waitForExistence(timeout: 10)); k.tap(); k.typeText("Yarin 16:30 Deniz dis hekimi"); sleep(1); shot("7-klavye-yakala")
        let e = app.webViews.buttons["Ekle"].firstMatch, t = app.keyboards.firstMatch; XCTAssertTrue(e.exists && t.exists, "ekle düğmesi ve klavye var")
        XCTAssertLessThanOrEqual(e.frame.maxY, t.frame.minY + 1, "ekle düğmesi klavyenin üstünde"); XCTAssertTrue(e.isHittable)
        e.tap(); XCTAssertTrue(el("Dis hekimi").waitForExistence(timeout: 10), "klavye açıkken eklendi"); sleep(1); shot("9-klavye-sonrasi")
    }

    // Alt çubuktaki mikrofon: eklenti yanıt veriyor, ya Apple onayı ya telefonun izin sorusu ya da dinleme ekranı geliyor
    func testC_Mikrofon() throws {
        app.launch(); XCTAssertTrue(btn("Yaz, yapıştır").waitForExistence(timeout: 60), "ana ekran"); let m = btn("Konuşarak yaz")
        guard m.waitForExistence(timeout: 10) else { shot("10-mikrofon-yok"); throw XCTSkip("Bu simülatörde ses tanıma yok") }
        m.tap(); sleep(2); shot("10-mikrofon"); if btn("Kabul et").exists { btn("Kabul et").tap() }
        let a = XCUIApplication(bundleIdentifier: "com.apple.springboard").alerts; for i in 0..<2 where a.firstMatch.waitForExistence(timeout: 8) { shot("11-izin-\(i)"); a.buttons.element(boundBy: 1).tap(); sleep(1) }   // Konuşma Tanıma, sonra Mikrofon
        sleep(2); shot("12-dinleme"); XCTAssertEqual(app.state, .runningForeground, "uygulama çökmedi"); XCTAssertTrue(app.webViews.textViews.firstMatch.exists, "yakalama ekranı açık")
        XCTAssertFalse(el("Mikrofon izni kapalı").exists, "izin verildi"); if btn("Bitir").exists { btn("Bitir").tap(); sleep(3); shot("13-bitti") }
    }

    // WhatsApp'tan “Paylaş › Pitirfam” ile gelen ekran görüntüsü
    func testB_GorselPaylas() {
        app.launchEnvironment["PF_GORSEL"] = "/tmp/pf-mesaj.png"; app.launch(); sleep(2)
        XCTAssertTrue(el("Bulduklarım").waitForExistence(timeout: 60), "görüntüden plan çıktı"); sleep(1); shot("8-gorsel"); XCTAssertTrue(btn("kalemi ekle").exists)
    }
}
