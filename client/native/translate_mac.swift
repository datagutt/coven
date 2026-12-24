// Apple's translation has no Objective-C side, and Blood builds no Swift. So tools/translate.sh turns
// this file into translate_mac.S; run it after every change here. Everything else is in translate_mac.m.
import Foundation
import Translation

public typealias Languages = @convention(c) (UnsafePointer<CChar>) -> Void
public typealias Answer = @convention(c) (Int64, Int32, UnsafePointer<CChar>) -> Void

/// Tells the languages macOS can translate, one a line.
@_cdecl("coven_swift_languages") public func languages(_ tell: @escaping Languages) {
    guard #available(macOS 26.0, *) else { return }
    Task.detached { tell(await LanguageAvailability().supportedLanguages.map(\.minimalIdentifier).joined(separator: "\n")) }
}

/// Sessions by their languages. macOS spends 10 ms of the main thread on making one, and as much on
/// saying whether a language is there, so they are kept and tried.
@available(macOS 26.0, *) actor Sessions {
    static let all = Sessions()
    var made: [String: TranslationSession] = [:]

    func translate(_ text: String, _ from: String, _ to: String) async -> (Int32, String) {
        let key = from + " " + to
        // Made this way it can't ask to download anything.
        let session = made[key] ?? TranslationSession(installedSource: Locale.Language(identifier: from), target: Locale.Language(identifier: to))
        made[key] = session
        do { return (1, try await session.translate(text).targetText) } catch {
            made[key] = nil  // The next one may find that the language is there now.
            switch error {
            case TranslationError.notInstalled: return (2, "")
            case TranslationError.unsupportedLanguagePairing, TranslationError.unsupportedSourceLanguage, TranslationError.unsupportedTargetLanguage: return (3, "")
            default: return (4, "")
            }
        }
    }
}

/// Answers with 1 and the translation, or with 2 when macOS has yet to download a language, 3 when it
/// can't translate between these two and 4 when it failed.
@_cdecl("coven_swift_translate") public func translate(_ id: Int64, _ text: UnsafePointer<CChar>, _ from: UnsafePointer<CChar>, _ to: UnsafePointer<CChar>, _ answer: @escaping Answer) {
    guard #available(macOS 26.0, *) else { return }
    let text = String(cString: text), from = String(cString: from), to = String(cString: to)
    Task.detached {
        let (what, said) = await Sessions.all.translate(text, from, to)
        answer(id, what, said)
    }
}
