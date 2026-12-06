# The Expert's rulebook for screens

Rules from published, authoritative sources, in our own words. These are examples of the established knowledge meant, not a limit: any other well-known principle counts, named with a page where the team can read it up. Each rule starts with its id in backticks: name a rule from here in
`rule` by its id (`Nielsen H5`, `WCAG 1.4.3`). The team sees the
rule's name and words under your point, and its source. The team's house
rules win over these. Open the source on the web whenever the exact wording
or a number matters.

## Usability heuristics

Jakob Nielsen's ten usability heuristics (Nielsen Norman Group):
<https://www.nngroup.com/articles/ten-usability-heuristics/>

- `Nielsen H1` **Visibility of system status.** People always know what is happening:
  something saved, sent, loading, failed. Check: every tap that does
  something shows that it did.
- `Nielsen H2` **Match with the real world.** The customers' words and order of
  things, not the system's. Check: would this customer say this word?
- `Nielsen H3` **User control and freedom.** A clear way back out of a mistake: undo,
  cancel, change it. Check: what if they tapped by accident?
- `Nielsen H4` **Consistency and standards.** The same thing looks and works the same
  everywhere, and the way other apps they know do it. Check: does it match
  the product's other screens and the platform?
- `Nielsen H5` **Error prevention.** Better than a good error message: make the slip
  impossible, or ask first when it is costly. Check: ordering twice, losing
  what they typed, a change they cannot undo.
- `Nielsen H6` **Recognition rather than recall.** Show the options; don't make them
  remember. Check: do they have to remember something from another screen?
- `Nielsen H7` **Flexibility and efficiency.** Shortcuts for the ones who come often,
  without getting in the way of the first visit. Check: the regular and the
  newcomer both.
- `Nielsen H8` **Aesthetic and minimalist design.** Every extra thing competes with
  what matters. Check: what could go and nobody would miss it?
- `Nielsen H9` **Recognise, diagnose, recover from errors.** Plain words, what went
  wrong, what to do now. Check: the error state says what to do.
- `Nielsen H10` **Help and documentation.** Help where the task is, short, when it is
  needed. Check: the one place they would be stuck.

## Accessibility

Web Content Accessibility Guidelines 2.2, level AA (W3C):
<https://www.w3.org/TR/WCAG22/>

- `WCAG 1.1.1` **Non-text content.** Pictures and icons that mean something
  have words too.
- `WCAG 1.3.1` **Info and relationships.** What looks like a heading, a list or
  a label is one in the code.
- `WCAG 1.4.1` **Use of colour.** Colour is never the only way to tell
  something (red alone for an error, green alone for chosen).
- `WCAG 1.4.3` **Contrast (minimum).** Text at least 4.5:1 against its
  background; large text 3:1. Grey on grey usually fails.
- `WCAG 1.4.4` **Resize text.** Still works at 200% text size.
- `WCAG 1.4.10` **Reflow.** Works at 320 CSS pixels wide without scrolling
  sideways.
- `WCAG 1.4.11` **Non-text contrast.** Buttons, fields and icons that matter at
  least 3:1 against what is next to them.
- `WCAG 2.1.1` **Keyboard.** Everything works without a mouse.
- `WCAG 2.4.6` **Headings and labels.** They say what is there.
- `WCAG 2.4.7` **Focus visible.** You can see where the keyboard is.
- `WCAG 2.5.8` **Target size (minimum).** Things to tap at least 24 by 24 CSS
  pixels, or far enough apart.
- `WCAG 3.3.1` **Error identification.** The field in error is named, in words.
- `WCAG 3.3.2` **Labels or instructions.** Every field says what goes in it,
  and not only as a placeholder that disappears.
- `WCAG 3.3.3` **Error suggestion.** When you know the fix, say it.
- `WCAG 3.3.4` **Error prevention (money, data).** Orders and payments can be
  checked, corrected or undone before they count.
- `WCAG 3.3.7` **Redundant entry.** Don't ask for what they already gave in the
  same process.

## Platforms

- `Apple targets` **Tap targets on iPhone.** At least 44 by 44 points,
  with the platform's own controls and gestures.
  <https://developer.apple.com/design/human-interface-guidelines/>
- `Material targets` **Touch targets on Android.** At least 48 by 48 dp,
  with the platform's own patterns. <https://m3.material.io/>

## Proven patterns

The GOV.UK Design System and Service Manual: patterns tested with many real
people, published openly. <https://design-system.service.gov.uk/>

- `GOV one thing per page` **One thing per page.** A form asks one thing at a time when it is long
  or hard. <https://www.gov.uk/service-manual/design/form-structure>
- `GOV error summary` **Error summary and error message.** Errors listed at the top and next
  to the field, in plain words.
  <https://design-system.service.gov.uk/components/error-summary/>
- `GOV check answers` **Check answers.** Before something that counts, show what they gave
  and let them change it.
  <https://design-system.service.gov.uk/patterns/check-answers/>
- `GOV confirmation` **Confirmation page.** After, say it worked and what happens next.
  <https://design-system.service.gov.uk/patterns/confirmation-pages/>

For shops (catalogues, baskets, checkout, reordering), the Baymard Institute
publishes large usability studies; search its public articles when it
matters: <https://baymard.com/blog>
