import AVFoundation
import SwiftUI
import UIKit
import WebKit

@main
struct GoBlastApp: App {
    init() {
        // Звуки игры не прерывают музыку и слушаются переключателя «без звука»
        try? AVAudioSession.sharedInstance().setCategory(.ambient)
    }

    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .statusBarHidden()
                .defersSystemGestures(on: .bottom)
        }
    }
}

/// Показывает игру из папки web, которая лежит внутри приложения.
struct GameView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.userContentController.add(context.coordinator, name: "native")

        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.isOpaque = false
        view.backgroundColor = UIColor(red: 0.05, green: 0.13, blue: 0.31, alpha: 1)
        view.scrollView.isScrollEnabled = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        context.coordinator.open(in: view)
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}

    final class Coordinator: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
        private let key = "kubiki.v1"

        func open(in view: WKWebView) {
            guard let folder = Bundle.main.url(forResource: "web", withExtension: nil) else {
                assertionFailure("В приложении нет папки web")
                return
            }
            // Отдаём игре сохранение до её запуска
            let scripts = view.configuration.userContentController
            scripts.removeAllUserScripts()
            if let saved = UserDefaults.standard.string(forKey: key),
               let data = try? JSONEncoder().encode([saved]),
               let json = String(data: data, encoding: .utf8) {
                scripts.addUserScript(WKUserScript(source: "window.__saved = \(json)[0];",
                                                   injectionTime: .atDocumentStart,
                                                   forMainFrameOnly: true))
            }
            view.loadFileURL(folder.appendingPathComponent("index.html"), allowingReadAccessTo: folder)
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let body = message.body as? [String: Any], let type = body["type"] as? String else { return }
            if type == "save", let data = body["data"] as? String {
                UserDefaults.standard.set(data, forKey: key)
            } else if type == "haptic", let kind = body["kind"] as? String {
                vibrate(kind)
            }
        }

        private func vibrate(_ kind: String) {
            switch kind {
            case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "error": UINotificationFeedbackGenerator().notificationOccurred(.error)
            case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
            case "medium": UIImpactFeedbackGenerator(style: .medium).impactOccurred()
            default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
        }

        // Приложение открывает только свои файлы, в сеть не ходит
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
        }

        // iOS может выгрузить игру из памяти в фоне, тогда открываем её заново с сохранения
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            open(in: webView)
        }
    }
}
