# The Marketplace no longer scrolls sideways on a German phone

On a phone, the three tabs (Erweiterungen, Verbindungen, Produkt-Kits) now fit in one row, so the page only scrolls up and down. To make room, the tabs have no icons on phones and a little less space at their sides. Wider screens keep the icons. You have nothing to do.

Before, the third tab broke over two lines and the page ran off the right edge:

![Before: the page is wider than the phone](issue-1161-before.png)

After:

![After: the three tabs fit on a 390px German phone](issue-1161-german.png)

I tried the built page, as it would be released, with the demo project.

- [x] No sideways scrolling in German, Italian and English at 390px and 360px wide, on all three tabs

  To try it: open the Marketplace on a phone, or make the browser window narrow.

  ![The Product kits tab in German](issue-1161-kits.png)

- [x] On a very narrow phone (320px), German and Italian move the third tab onto a second row instead of making the page wider

  ![At 320px the third tab sits on a second row](issue-1161-narrow.png)

- [x] The white marker stays on the chosen tab: after pressing twice, going back, turning the phone and in both rows
- [x] The details window of an extension, a connection and a kit also fits a 390px German phone
- [x] From 640px wide the tabs have their icons as before

<!-- software-factory:try-it %7B%22open%22%3A%22%2Fmarketplace%22%2C%22setUp%22%3A%22%22%7D -->
