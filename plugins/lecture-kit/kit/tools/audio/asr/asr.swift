// asr <wav> <startSec> <durSec> <chunkSec> : on-device transcription, prints "absSec<TAB>text" per phrase
import Foundation; import Speech; import AVFoundation
let a = CommandLine.arguments; let url = URL(fileURLWithPath: a[1]); let st = Double(a[2])!, dur = Double(a[3])!, ch = Double(a[4])!
var authd = false
SFSpeechRecognizer.requestAuthorization { s in print("auth", s.rawValue); authd = true }
while !authd { RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.1)) }; fflush(stdout)
let rec = SFSpeechRecognizer(locale: Locale(identifier: "en-US"))!
let inF = try! AVAudioFile(forReading: url); let sr = inF.processingFormat.sampleRate
var t = st
while t < st + dur {
  let len = min(ch, st + dur - t)
  let tmp = URL(fileURLWithPath: NSTemporaryDirectory() + "asrchunk.caf"); try? FileManager.default.removeItem(at: tmp)
  inF.framePosition = AVAudioFramePosition(t * sr)
  let buf = AVAudioPCMBuffer(pcmFormat: inF.processingFormat, frameCapacity: AVAudioFrameCount(len * sr))!
  try! inF.read(into: buf, frameCount: AVAudioFrameCount(len * sr))
  let out = try! AVAudioFile(forWriting: tmp, settings: inF.processingFormat.settings); try! out.write(from: buf)
  let req = SFSpeechURLRecognitionRequest(url: tmp); req.requiresOnDeviceRecognition = true; req.shouldReportPartialResults = false
  if #available(macOS 13, *) { req.addsPunctuation = true }
  var done = false
  rec.recognitionTask(with: req) { res, err in
    if let r = res, r.isFinal {
      var line = ""; var ls = -1.0; var last = -1.0
      for seg in r.bestTranscription.segments {
        if ls < 0 { ls = seg.timestamp }
        if last >= 0 && seg.timestamp - last > 1.2 { print(String(format: "%.1f\t%@", t + ls, line)); line = ""; ls = seg.timestamp }
        line += (line.isEmpty ? "" : " ") + seg.substring; last = seg.timestamp + seg.duration
      }
      if !line.isEmpty { print(String(format: "%.1f\t%@", t + ls, line)) }
      done = true
    } else if err != nil { print(String(format: "%.1f\t[no speech] %@", t, err!.localizedDescription)); done = true }
  }
  while !done { RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.1)) }; fflush(stdout); t += len
}
