# DEVICE-TEST — MACRA app, Dec-24 release

For the owner, on a real Android phone (and an iPhone when the Apple account is ready).
Claude could not run these: there is no phone or emulator on this PC.

## Build a preview APK

```powershell
cd e:\Macra_Backend\frontends\Macra_User_App
git checkout feat/macra-dec24-fixes
npx eas-cli@latest build --profile preview --platform android
```

Install the APK from the link EAS prints. The `preview` profile points at the test API with mocks off (`eas.json`).
For the native Google map, set `GOOGLE_MAPS_ANDROID_API_KEY` in EAS env first (see `DEPLOY.md` step 3); without it the app uses the web map.

## Checklist (write PASS/FAIL next to each)

| # | Test | How | Expected |
|---|---|---|---|
| 1 | Launch, no crash | Install, open. Kill and reopen 3 times | MACRA splash on off-white, then home. No red screen, no freeze on splash (fonts fall back after 4 s at most) |
| 2 | Login persists | Sign in with a test number. Kill the app, reopen | Still signed in, no OTP asked |
| 3 | Login persists offline | Turn on airplane mode, reopen the app | Opens signed in (cached data or an offline message), not the login screen |
| 4 | Login persists after a name edit | Profile → edit name → save, kill, reopen | Still signed in, new name shown |
| 5 | Session lasts 30 days from last open | (long test) Open at least once every few weeks | Never logged out while used at least once in 30 days |
| 6 | Keyboard on cart login | Log out, add an item, open Cart, tap the phone field | The sign-in sheet and its button stay above the keyboard |
| 7 | Status bar on home | Open Home on a phone with a notch / punch-hole | Nothing is hidden behind the clock / camera; header starts below the status bar |
| 8 | Closed kitchen | Set the kitchen Closed in the Kitchen app, open Cart | "Kitchen is currently closed" with the opening time; "Proceed to Payment" is disabled |
| 9 | ETA range | Open a dish / cart in the delivery area | Delivery time shows as a range, e.g. "30–35 min", never "Live ETA" |
| 10 | Map pin | Add address → move the map with one finger, release | Pin stays smooth while dragging; address updates once after you let go; Confirm is disabled until it updates |
| 11 | Pin accuracy | Put the pin tip exactly on your building's entrance, Confirm, open the saved address on the map | Saved point is where the pin tip was (not ~15 m north) |
| 12 | Delete account blocked during order | Place a COD test order, then Profile → Account Settings → Delete Account | Message: you have an order in progress; account not deleted |
| 13 | Delete account | After the order is delivered/cancelled, repeat 12 | Account deleted, signed out, back to login. Signing in again with the same number creates a new empty account |
| 14 | Fonts and colours | Look at Home, a dish, Cart, Payment success, Welcome | Headings in Plus Jakarta Sans (bold), body in Inter; body text is charcoal, pink only on buttons/accents; "Order placed" and the welcome headings are extra-bold |
| 15 | Logo on location page | Open the app outside the delivery area (or Coming Soon view) | MACRA wordmark shows, not a broken image |
| 16 | Privacy and Terms | Profile → Privacy Policy / Terms | Real text, no "DEMO NOTICE"; Cash on Delivery mentioned; emails privacy@macra.in / support@macra.in |
| 17 | Notification tap from a killed app | Kill the app, send yourself an order update push, tap it | App opens straight on that order's tracking screen |
| 18 | Support photo | Help → new ticket → add photo from camera and gallery | Both work; permission prompts use the MACRA texts |

Report FAILs with a screenshot and the phone model / Android version.
