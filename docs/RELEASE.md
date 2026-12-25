# Release guide

One codebase, one build of the game, wrapped per platform. Every push to `main` runs `.github/workflows/build.yml`, which builds the packages below. Download them from the Actions tab.

| Platform | How it ships | Status | What only the owner can do |
| --- | --- | --- | --- |
| Web | `dist/` on any host, installable as an app | Ready | Pick a host |
| Windows, macOS, Linux | Electron (`npm run dist:win`, `dist:mac`, `dist:linux`) | Builds | Code signing certificates, a Steam, Epic or itch.io account |
| Android | Capacitor project in `android/` | Builds | Google Play developer account and an upload signing key |
| iPhone, iPad | Capacitor project in `ios/` | Project ready, needs a Mac or CI to compile | Apple Developer account, signing |
| Xbox | UWP app with WebView2 in `platforms/xbox/` | Project ready for Developer Mode testing | Partner Center account, ID@Xbox concept approval |
| PlayStation 5 | Needs a port, see below | Controller support ready, no package | PlayStation Partners approval, dev kit, signed agreement |

## Xbox

1. Put a retail Xbox in Developer Mode, install the package from the `xbox-uwp` build and play it. This is the first real test on hardware.
2. Apply to ID@Xbox and submit the game concept. Microsoft lists no fee to apply, certify or publish.
3. Ask them directly whether they accept a UWP game for your concept. Microsoft points managed partners at its native GDK, and WebView2 has not been available there. If they say no, Xbox needs the same port as PlayStation.

Replace `Identity Name` and `Publisher` in `Package.appxmanifest` with the values from Partner Center.

## PlayStation

Sony does not publish a supported way to run a browser game as a PS5 title, and its tools are only available to approved partners. No honest package can be built before that.

1. Register at https://partners.playstation.net with a studio profile and short project plan. Newly registered partners can be offered loan dev hardware.
2. Choose a port route: rebuild in an engine with official PS5 export (Unity, Unreal), or hire a porting studio that has a JavaScript and WebGL runtime for PS5.
3. What carries over: rules, tuning numbers, clown AI, dialogue, melodies and cutscene direction. Rendering and input get rewritten.

Doing the engine port once also covers a native Xbox build and Nintendo Switch.

## Store checklist

- Change the app id `com.fullcourtcarnage.game` now if you want a different one. It is permanent after the first store upload. It is set in `package.json`, `capacitor.config.json`, `android/` and `ios/`.
- Get a trademark search on the name.
- Age rating: complete the IARC questionnaire. Expect a teen rating for cartoon violence and scary clowns.
- Privacy: the game collects nothing and makes no network requests. Progress is saved on the device only.
- Back up the Android signing key.
- Test on a real low-end phone. Graphics scale down automatically, or choose Low in settings.
