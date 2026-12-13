# Install on iPhone — free, no Xcode

1. Open https://zrsaimun.github.io/credit-card-utilisation-management-simulator/ in Safari.
2. Tap Share, then Add to Home Screen. Enable Open as Web App if shown, then tap Add.
3. Launch Card Simulator from its new Home Screen icon. Keep internet on until it says Ready for offline use.

This is an installable web app, not an App Store download. It needs no Apple Developer subscription. Core calculations and locally saved scenarios work offline after the initial cache finishes. The app precaches its public HTML, JavaScript (including charts and exports), CSS and icons. Third-party fonts may fall back to system fonts offline. It never caches API responses, bank data or authentication requests. Email delivery remains a separate server task and is not enabled by installation; cloud services and sign-in require internet. It does not add push notifications.

Save current work as a scenario in Reports. Export a JSON backup before moving from Safari to the installed app, clearing browser storage or deleting the app. Storage can be separate and can be removed by iOS. Import the backup through Reports in the installed app. The offline cache is not a backup of your scenarios.

Updates are checked online. An Update available button lets you save first and then reload; the app does not automatically refresh away unsaved work. Only this app's versioned caches are removed on update; local scenario storage is not cleared.

The native Swift/Capacitor project remains available separately in IOS_SETUP.md. This Home Screen option avoids Mac/Xcode/signing requirements.

Official Apple installation instructions: https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios
