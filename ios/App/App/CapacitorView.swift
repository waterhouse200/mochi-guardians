import SwiftUI
import Capacitor
import GameKit

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        MochiBridgeViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Registers the app's own native plugins with the web view.
class MochiBridgeViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(GameCenterPlugin())
    }
}

/// Sign in with Apple Game Center. JS: `registerPlugin('GameCenter').signIn()` → { name, id }.
/// Needs the app to be set up for Game Center in App Store Connect; until then Apple answers with an error.
@objc(GameCenterPlugin)
public class GameCenterPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GameCenterPlugin"
    public let jsName = "GameCenter"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise)
    ]
    private var pending: CAPPluginCall?

    private func info(_ p: GKLocalPlayer) -> [String: Any] {
        ["name": p.displayName, "id": p.teamPlayerID]
    }

    @objc func signIn(_ call: CAPPluginCall) {
        let player = GKLocalPlayer.local
        if player.isAuthenticated { call.resolve(info(player)); return }
        pending = call
        player.authenticateHandler = { [weak self] vc, error in
            guard let self = self else { return }
            if let vc = vc {
                // Apple's own sign-in sheet.
                DispatchQueue.main.async { self.bridge?.viewController?.present(vc, animated: true) }
                return
            }
            guard let call = self.pending else { return }
            self.pending = nil
            if player.isAuthenticated { call.resolve(self.info(player)) }
            else { call.reject(error?.localizedDescription ?? "Game Center sign-in was cancelled.") }
        }
    }
}
