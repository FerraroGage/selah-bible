# iPhone and iPad

## Option 1: use it today, no Mac needed
Open the website in Safari, tap Share, then **Add to Home Screen**. Selah opens full screen, keeps working
offline and reads aloud with the phone's Siri voices. Apple doesn't let web apps put widgets on the
home screen, though, so if you want widgets you'll need option 2.

## Option 2: the native app with widgets
This one needs a Mac with Xcode 26 or newer and an Apple Developer account.
```bash
npm install
npm run build:native          # NATIVE=1 build + cap sync (Node 24+)
npx cap open ios              # opens ios/App/App.xcodeproj
```
The bridge plugin (`ios/App/App/CapacitorView.swift`) and the `selah://` URL scheme are already in place.
Adding the widget takes a few steps in Xcode:

1. Go to **File › New › Target… › Widget Extension**. Call it `SelahWidget` and untick “Include Configuration App Intent”.
2. Delete the Swift files Xcode made in the new group and drag in `ios/App/SelahWidget/SelahWidget.swift`
   (target membership: SelahWidget only).
3. Pick the **App** target, open Signing & Capabilities, choose **+ Capability › App Groups** and add `group.app.selah.bible`.
   Then do the same thing on the **SelahWidget** target with the same group name.
4. Set your Apple Developer team on both targets. The bundle IDs will end up as `app.selah.bible` and
   `app.selah.bible.SelahWidget`.
5. Run it on a phone, long-press the home screen, tap **+** and add Selah. There are small, medium and large sizes
   plus a rectangular one for the Lock Screen. The widget shows whatever you chose in the app's Settings (verse of the day,
   pinned verse or continue reading), and it flips to the next day's verse at midnight for a week even if the app stays closed.

To publish it, go to Product › Archive › Distribute App › App Store Connect. Apple will ask for a privacy policy URL.
Selah doesn't collect anything (it all stays on the device), so on the App Privacy form you can answer “Data Not Collected”.
