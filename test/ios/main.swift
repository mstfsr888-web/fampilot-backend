import Foundation
// Mac'te aynı okuma kodunu dener: swiftc Okuma.swift main.swift && ./okuma dosya dil
let a = CommandLine.arguments
let s = try Okuma.yazi(try Data(contentsOf: URL(fileURLWithPath: a[1])), dil: a[2])
let d = try JSONSerialization.data(withJSONObject: s.map { ["t": $0.t, "x": $0.x, "y": $0.y, "w": $0.w, "h": $0.h] as [String: Any] })
print(String(data: d, encoding: .utf8)!)
