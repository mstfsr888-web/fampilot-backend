import CoreGraphics
import Foundation
import ImageIO
import PDFKit
import Vision

// Görüntü ve PDF'ten yazı okur. Apple'ın Vision kitaplığı telefonun içinde çalışır, hiçbir şey dışarı gönderilmez.
enum Okuma {
    struct Satir { let t: String; let x, y, w, h: Double }   // 0-1 arası, sol üst köşe

    static func yazi(_ veri: Data, dil: String) throws -> [Satir] {
        if let pdf = PDFDocument(data: veri) { return try pdfYazi(pdf, dil: dil) }
        guard let k = CGImageSourceCreateWithData(veri as CFData, nil), let g = CGImageSourceCreateImageAtIndex(k, 0, nil) else {
            guard let m = String(data: veri, encoding: .utf8) else { return [] }
            return duz(m)
        }
        let p = CGImageSourceCopyPropertiesAtIndex(k, 0, nil) as? [CFString: Any]
        let yon = CGImagePropertyOrientation(rawValue: (p?[kCGImagePropertyOrientation] as? UInt32) ?? 1) ?? .up
        return try gorsel(g, yon: yon, dil: dil)
    }

    // Düz metin satırları kutusuz döner; birleştirilmez
    private static func duz(_ m: String) -> [Satir] { m.components(separatedBy: "\n").map { Satir(t: $0, x: 0, y: 0, w: 0, h: 0) } }

    static func gorsel(_ g: CGImage, yon: CGImagePropertyOrientation = .up, dil: String) throws -> [Satir] {
        let i = VNRecognizeTextRequest(); i.recognitionLevel = .accurate
        let var_ = (try? i.supportedRecognitionLanguages()) ?? []
        i.usesLanguageCorrection = var_.contains { $0.hasPrefix(dil) }   // eski iOS Türkçe bilmez; başka dilin sözlüğüyle düzeltmesin
        let ist = [dil, "en", "es", "tr"].compactMap { d in var_.first { $0.hasPrefix(d) } }
        if !ist.isEmpty { i.recognitionLanguages = ist.reduce(into: []) { if !$0.contains($1) { $0.append($1) } } }
        try VNImageRequestHandler(cgImage: g, orientation: yon, options: [:]).perform([i])
        return (i.results ?? []).compactMap { r in
            guard let c = r.topCandidates(1).first, c.confidence > 0.25 else { return nil }
            let b = r.boundingBox
            return Satir(t: c.string, x: b.minX, y: 1 - b.maxY, w: b.width, h: b.height)
        }
    }

    private static func pdfYazi(_ pdf: PDFDocument, dil: String) throws -> [Satir] {
        var out: [Satir] = []
        for n in 0..<min(pdf.pageCount, 6) {
            guard let s = pdf.page(at: n) else { continue }
            if let m = s.string, m.trimmingCharacters(in: .whitespacesAndNewlines).count > 20 { out += duz(m); continue }
            let k = s.bounds(for: .mediaBox), o = 2.0; let en = Int(k.width * o), boy = Int(k.height * o)
            guard en > 0, boy > 0, let c = CGContext(data: nil, width: en, height: boy, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue) else { continue }
            c.setFillColor(CGColor(red: 1, green: 1, blue: 1, alpha: 1)); c.fill(CGRect(x: 0, y: 0, width: en, height: boy)); c.scaleBy(x: o, y: o); s.draw(with: .mediaBox, to: c)
            if let g = c.makeImage() { out += try gorsel(g, dil: dil).map { Satir(t: $0.t, x: $0.x, y: $0.y + Double(n), w: $0.w, h: $0.h) } }
        }
        return out
    }
}
