# Card Simulator for iPhone

This repository includes a Capacitor 8 iOS app, with the existing React simulator bundled inside a Swift/Xcode project. It does not open the public website to run its calculations. It remains Simulation Only and does not connect to banks or make payments.

## What this first version includes

- Dashboard, card editing, allocation, monthly cycle, calendar and financial maths.
- Offline calculations and scenarios saved locally inside the app.
- Native sharing for PDF, Excel, CSV, text, JSON backups and reminder calendar files: choose Save to Files in the iPhone share sheet.
- An original app icon, launch artwork, safe-area support and larger touch controls.

Website data is not automatically copied into the app. Export a scenario JSON backup from the website, save it in Files, and import it from Reports in the app. Uninstalling the app can remove its local data; keep backups. This version has no Face ID lock, native push notifications or automatic server sync. Native sign-in, subscriptions and analytics are disabled pending a separate native integration review. Server email reminders remain independent and their deployment/access issues are not resolved by installing this app. External fonts may use the network; system fonts provide the offline fallback. Browser Print is omitted in the app; share the PDF instead.

## Build and run on your iPhone

Requirements: a Mac, Xcode 26 or later, Node 22 or later, an Apple Account, and an iPhone. Capacitor 8 uses Swift Package Manager here; CocoaPods is not required.

```bash
npm ci
npm run ios:sync
npm run ios:open
```

In Xcode select the App target, open Signing & Capabilities, enable automatic signing, and select your own Apple team. The proposed bundle identifier is `uk.co.tripbhai.creditcardsimulator`; change it if your team cannot register it (also update capacitor.config.json). Connect and trust your iPhone, enable Developer Mode if prompted, select it as the run destination, then press Run. Do not put certificates, provisioning profiles, Apple credentials or server secrets into GitHub.

A free Personal Team can install a development build for personal testing, but Apple provisioning expires after seven days and requires rebuilding. TestFlight/App Store distribution needs Apple Developer Program membership and a signed archive; neither an unsigned simulator artifact nor the website can be installed directly as an iPhone app. No membership purchase or store submission has been made.

## Validation and release status

`npm test` checks calculations and export routing; `npm run build` builds the website; `npm run ios:sync` builds and copies the native bundle. The iOS GitHub workflow compiles an unsigned simulator app on macOS. Its artifact is for the Mac iOS Simulator, not for a physical phone. A successful simulator build is not a physical-device test or App Store approval.

Before a TestFlight release, test device launch, rotation, offline save/reload, JSON backup import, each share-sheet export, VoiceOver, keyboard interactions and long reports on an iPhone. Review privacy disclosures and the required-reason API manifest if adding plugins, authentication, analytics or network services. Do not enable a production `server.url`; shipped app assets are bundled in `dist`.

Official references:
- https://capacitorjs.com/docs/v8/getting-started/environment-setup
- https://capacitorjs.com/docs/ios
- https://developer.apple.com/help/account/basics/about-your-developer-account/
