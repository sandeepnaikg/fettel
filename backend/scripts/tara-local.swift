import AVFoundation
import Foundation
import FoundationModels
import Speech

struct Message: Decodable {
    let role: String
    let content: String
}

struct ChatRequest: Decodable {
    let instructions: String
    let messages: [Message]
}

struct TaraOutput: Encodable {
    var text: String? = nil
    var chat: Bool? = nil
    var transcription: Bool? = nil
}

enum TaraLocalError: Error {
    case invalidCommand
    case modelUnavailable
    case speechUnavailable
}

func chat() async throws -> TaraOutput {
    guard SystemLanguageModel.default.isAvailable else { throw TaraLocalError.modelUnavailable }
    let request = try JSONDecoder().decode(ChatRequest.self, from: FileHandle.standardInput.readDataToEndOfFile())
    let context = request.messages.dropLast().suffix(8).map {
        "\($0.role == "assistant" ? "Tara" : "Student"): \($0.content.prefix(550))"
    }.joined(separator: "\n")
    let latest = request.messages.last?.content ?? ""
    let prompt = context.isEmpty ? latest : "Previous messages, for context:\n\(context)\n\nCurrent student message:\n\(latest)"
    let session = LanguageModelSession(instructions: request.instructions)
    let result = try await session.respond(to: prompt, options: GenerationOptions(maximumResponseTokens: 480))
    return TaraOutput(text: result.content)
}

func transcription(from path: String) async throws -> TaraOutput {
    guard SpeechTranscriber.isAvailable else { throw TaraLocalError.speechUnavailable }
    let locale = await SpeechTranscriber.supportedLocale(equivalentTo: Locale(identifier: "en-GB"))
        ?? Locale(identifier: "en-US")
    let transcriber = SpeechTranscriber(locale: locale, preset: .transcription)
    if let request = try await AssetInventory.assetInstallationRequest(supporting: [transcriber]) {
        try await request.downloadAndInstall()
    }
    let file = try AVAudioFile(forReading: URL(fileURLWithPath: path))
    let analyzer = SpeechAnalyzer(modules: [transcriber])

    async let transcript: String = {
        var text = ""
        for try await result in transcriber.results {
            if result.isFinal { text.append(contentsOf: result.text.characters) }
        }
        return text
    }()

    try await analyzer.start(inputAudioFile: file, finishAfterFile: true)
    return try await TaraOutput(text: transcript)
}

do {
    let arguments = CommandLine.arguments
    let output: TaraOutput
    switch arguments.dropFirst().first {
    case "probe":
        output = TaraOutput(chat: SystemLanguageModel.default.isAvailable, transcription: SpeechTranscriber.isAvailable)
    case "chat":
        output = try await chat()
    case "transcribe" where arguments.count == 3:
        output = try await transcription(from: arguments[2])
    default:
        throw TaraLocalError.invalidCommand
    }
    try FileHandle.standardOutput.write(contentsOf: JSONEncoder().encode(output))
} catch {
    FileHandle.standardError.write(Data("\(type(of: error))\n".utf8))
    exit(1)
}
