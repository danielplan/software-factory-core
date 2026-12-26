# Feature check of card #995

<!-- prettier-ignore-start -->

Try it on a card of a phone app (Expo) now stays on a page with a QR code for the card's own version, "Scan it with your phone's camera", and a link to each web version, the phone app's first. On a phone there is a button instead of the code. When there can be no code, the page says why and how to change it.

The trial copy points the app's `EXPO_PUBLIC_` addresses at itself or nowhere. When devices are let in, the backends the app needs listen on the network. A small entry point tells Expo Go which Expo account is signed in on this computer.

For the pull request: while a trial runs, its backend (made-up data) can be reached by others on the local network. Only the addresses in the app's settings are redirected; an address written into the app's own code is not covered.

Not seen: anything on a real phone.

## Proof

Not proven: promises 9, 10, 11, 12.

1. For a phone app, Try it's page shows a QR code for the card's own version, with 'Scan it with your phone's camera'.
   - **Did:** Ran Try it's own code on a phone app's card with devices let in, then showed that real answer on the Try page in the browser.
   - **Mocked:** The page was fed the answer from a separate run, because the copy's server lets no devices in. The Expo account name was made up.
   - **Saw:** The line and a QR code. The address behind it, on the copy's own port, served the app with the card's new title.
     ![](issue-995-check2-code-en.png)
   - **Verdict:** Proven
2. The web version stays, one tap away.
   - **Did:** Pressed Try it on the phone app's card, then opened the phone app's web link.
   - **Saw:** 'Open Phone app in the browser' and 'Open Shop in the browser'. The phone app showed 'Shop on your phone' and the items Oat milk, Sourdough loaf and Coffee beans.
     ![](issue-995-check2-devices-off.png)
     ![](issue-995-check2-web-phone.png)
   - **Verdict:** Proven
3. It is always the card's version with made-up data, and the app on the phone is pointed only at the trial copy.
   - **Did:** Read the app Expo served for the code; ran the phone tests (8 passed).
   - **Saw:** The served app had the card's title, its last backend address was the trial copy's, and the items were the demo's made-up ones. The test 'every address in the app's settings points at the copy, at this computer's network address, or nowhere' passed.
     ![](issue-995-check2-web-phone.png)
   - **Verdict:** Proven
4. The app's backend answers at this computer's network address, set only for the trial copy.
   - **Did:** With devices let in, asked the backend at the network address from this computer, then again after stopping the trial.
   - **Saw:** It answered with the items while the trial ran and refused the connection after it stopped.
   - **Verdict:** Proven
5. When a phone cannot reach this computer, the page says so and how to change it, in place of the code.
   - **Did:** Pressed Try it with devices not let in; showed the no-network state on the page.
   - **Mocked:** The no-network answer was changed by hand in the browser.
   - **Saw:** 'No code: Kobble lets no other devices in, because it was started with --local. Start it without --local…' and 'No code: this computer is on no network. Connect it to the Wi-Fi…'.
     ![](issue-995-check2-devices-off.png)
     ![](issue-995-check2-no-network-en.png)
   - **Verdict:** Proven
6. An app Expo Go cannot open says so in one sentence and offers the web version.
   - **Did:** Made the card's app ask for location in the background, then pressed Try it.
   - **Saw:** 'Expo Go cannot open this app, because it needs parts of its own. Try the web version.' with both web links.
     ![](issue-995-check2-expo-go.png)
   - **Verdict:** Proven
7. A product with no phone app shows no code.
   - **Did:** Pressed Try it on a card whose version has no phone app.
   - **Saw:** The tab went straight to the web page, as before.
     ![](issue-995-check2-web-product.png)
   - **Verdict:** Proven
8. The page is there in English, German and Italian, and on a phone it shows a button instead of a code.
   - **Did:** Opened the page in each language, wide and narrow, and as a touch phone.
   - **Mocked:** The page was fed the answer from the separate run; the phone was a touch-screen browser.
   - **Saw:** All words translated, nothing cut off. As a phone: 'Open on this phone' / 'Apri su questo telefono' and no code.
     ![](issue-995-check2-code-de-narrow.png)
     ![](issue-995-check2-phone-it.png)
     ![](issue-995-check2-phone-en.png)
   - **Verdict:** Proven
9. Scanning the code with a phone opens the card's version in Expo Go.
   - **Verdict:** Not proven: There is no phone here and I did not use an Expo account. The app's description carried the made-up account name when asked from this computer, but whether Expo Go accepts it is unknown.
   - **Look at:** The QR code on the Try page of a phone app's card
   - **Try it:** Run npx expo login on the computer and sign in to Expo Go with the same account. Then press Try it on a phone app's card and scan the code on the same Wi-Fi.
   - **Should see:** The card's version of the app opens in Expo Go.
10. On a phone, the button opens the app in Expo Go, on the page Try it names.
   - **Verdict:** Not proven: Only the link's address could be checked, not a real phone.
   - **Look at:** The 'Open on this phone' button
   - **Try it:** Open the Try page on your phone and press 'Open on this phone'.
   - **Should see:** Expo Go opens the card's app on the page the card is about.
11. A phone reaches the trial and its backend over Wi-Fi, so the app shows its data.
   - **Verdict:** Not proven: Both were asked at the network address from this computer only, not from another device or through the firewall.
   - **Look at:** The app's data on your phone
   - **Try it:** After scanning the code, look at a screen that loads data.
   - **Should see:** The made-up data, with no loading error.
12. After the trial ends, the phone says that it has ended, if Expo Go allows it.
   - **Verdict:** Not proven: No message of our own was built, and Expo Go's own screen could not be seen. After the stop the address refused connections.
   - **Look at:** The app on the phone after the trial ended
   - **Try it:** With the app open on your phone, decide or stop the card's trial, then reload the app.
   - **Should see:** Something that tells you the trial is over, not the app carrying on.

## Feature check limited

No phone here: the scan, the button on a phone, access from another device and what the phone shows after the trial ends could not be tried.

## Not checked

- An Expo app with the real NestJS backend: the demo's made-up service stood for it.
- The demo's web shop showed 'The data could not be loaded' in its trial; it read the made-up items list I added for the phone app, not anything the card changed.

## Next step

Nobody has scanned the code with a real phone. If Expo Go does not accept it, the code would not open the app, though the web version still works. Try it once on your phone before merging.

<!-- software-factory:check {"promises":[{"promise":"For a phone app, Try it's page shows a QR code for the card's own version, with 'Scan it with your phone's camera'.","verdict":"proven","did":"Ran Try it's own code on a phone app's card with devices let in, then showed that real answer on the Try page in the browser.","saw":"The line and a QR code. The address behind it, on the copy's own port, served the app with the card's new title.","mocked":"The page was fed the answer from a separate run, because the copy's server lets no devices in. The Expo account name was made up.","doubts":[5],"screenshots":["factory/runs/issue-995-check2-code-en.png"]},{"promise":"The web version stays, one tap away.","verdict":"proven","did":"Pressed Try it on the phone app's card, then opened the phone app's web link.","saw":"'Open Phone app in the browser' and 'Open Shop in the browser'. The phone app showed 'Shop on your phone' and the items Oat milk, Sourdough loaf and Coffee beans.","screenshots":["factory/runs/issue-995-check2-devices-off.png","factory/runs/issue-995-check2-web-phone.png"]},{"promise":"It is always the card's version with made-up data, and the app on the phone is pointed only at the trial copy.","verdict":"proven","did":"Read the app Expo served for the code; ran the phone tests (8 passed).","saw":"The served app had the card's title, its last backend address was the trial copy's, and the items were the demo's made-up ones. The test 'every address in the app's settings points at the copy, at this computer's network address, or nowhere' passed.","screenshots":["factory/runs/issue-995-check2-web-phone.png"]},{"promise":"The app's backend answers at this computer's network address, set only for the trial copy.","verdict":"proven","did":"With devices let in, asked the backend at the network address from this computer, then again after stopping the trial.","saw":"It answered with the items while the trial ran and refused the connection after it stopped."},{"promise":"When a phone cannot reach this computer, the page says so and how to change it, in place of the code.","verdict":"proven","did":"Pressed Try it with devices not let in; showed the no-network state on the page.","saw":"'No code: Kobble lets no other devices in, because it was started with --local. Start it without --local…' and 'No code: this computer is on no network. Connect it to the Wi-Fi…'.","mocked":"The no-network answer was changed by hand in the browser.","screenshots":["factory/runs/issue-995-check2-devices-off.png","factory/runs/issue-995-check2-no-network-en.png"]},{"promise":"An app Expo Go cannot open says so in one sentence and offers the web version.","verdict":"proven","did":"Made the card's app ask for location in the background, then pressed Try it.","saw":"'Expo Go cannot open this app, because it needs parts of its own. Try the web version.' with both web links.","screenshots":["factory/runs/issue-995-check2-expo-go.png"]},{"promise":"A product with no phone app shows no code.","verdict":"proven","did":"Pressed Try it on a card whose version has no phone app.","saw":"The tab went straight to the web page, as before.","screenshots":["factory/runs/issue-995-check2-web-product.png"]},{"promise":"The page is there in English, German and Italian, and on a phone it shows a button instead of a code.","verdict":"proven","did":"Opened the page in each language, wide and narrow, and as a touch phone.","saw":"All words translated, nothing cut off. As a phone: 'Open on this phone' / 'Apri su questo telefono' and no code.","mocked":"The page was fed the answer from the separate run; the phone was a touch-screen browser.","doubts":[6],"screenshots":["factory/runs/issue-995-check2-code-de-narrow.png","factory/runs/issue-995-check2-phone-it.png","factory/runs/issue-995-check2-phone-en.png"]},{"promise":"Scanning the code with a phone opens the card's version in Expo Go.","verdict":"not-proven","why":"There is no phone here and I did not use an Expo account. The app's description carried the made-up account name when asked from this computer, but whether Expo Go accepts it is unknown.","doubts":[1,7,8,9],"look_at":"The QR code on the Try page of a phone app's card","try_it":"Run npx expo login on the computer and sign in to Expo Go with the same account. Then press Try it on a phone app's card and scan the code on the same Wi-Fi.","should_see":"The card's version of the app opens in Expo Go."},{"promise":"On a phone, the button opens the app in Expo Go, on the page Try it names.","verdict":"not-proven","why":"Only the link's address could be checked, not a real phone.","doubts":[3],"look_at":"The 'Open on this phone' button","try_it":"Open the Try page on your phone and press 'Open on this phone'.","should_see":"Expo Go opens the card's app on the page the card is about."},{"promise":"A phone reaches the trial and its backend over Wi-Fi, so the app shows its data.","verdict":"not-proven","why":"Both were asked at the network address from this computer only, not from another device or through the firewall.","doubts":[4,10],"look_at":"The app's data on your phone","try_it":"After scanning the code, look at a screen that loads data.","should_see":"The made-up data, with no loading error."},{"promise":"After the trial ends, the phone says that it has ended, if Expo Go allows it.","verdict":"not-proven","why":"No message of our own was built, and Expo Go's own screen could not be seen. After the stop the address refused connections.","doubts":[2,11],"look_at":"The app on the phone after the trial ended","try_it":"With the app open on your phone, decide or stop the card's trial, then reload the app.","should_see":"Something that tells you the trial is over, not the app carrying on."}],"limited":"No phone here: the scan, the button on a phone, access from another device and what the phone shows after the trial ends could not be tried.","not_checked":["An Expo app with the real NestJS backend: the demo's made-up service stood for it.","The demo's web shop showed 'The data could not be loaded' in its trial; it read the made-up items list I added for the phone app, not anything the card changed."],"next_step":{"answer":"try-first","say":"Nobody has scanned the code with a real phone. If Expo Go does not accept it, the code would not open the app, though the web version still works. Try it once on your phone before merging."}} -->

<!-- prettier-ignore-end -->
