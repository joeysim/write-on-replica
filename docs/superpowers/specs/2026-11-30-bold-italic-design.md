# Bold and italic

Approved approach: 2026-11-30. A project.

## Intent

A writer can make words bold or italic in Write On, with a shortcut or by typing Markdown.
The saved file stays clean Markdown that other tools read correctly. Underline is not part
of this work.

## Goals

- **Shortcuts.** Cmd+B and Cmd+I in a new Format menu, between Edit and View. Ctrl+B and
  Ctrl+I do the same, to match the app's other Control shortcuts
  (`web/src/features/shortcuts.js`). The app already takes Control keys before WebKit.
- **What a shortcut acts on.** It acts on the selection, or on the word at the caret when
  nothing is selected. This is how Ghost (Ctrl+/) and Alternatives choose their text. If
  all of that text is bold, Cmd+B removes bold. Otherwise it makes all of it bold. Italic
  works the same.
- **Typing Markdown.** Type `**word**`, and the word becomes bold. Type `*word*`, and the
  word becomes italic. The asterisks go away when you type the closing marker, as `# `
  goes away for a heading. Text between the markers cannot start or end with a space, so
  `5 * 3 * 2` stays as it is.
- **Saved file.** The Markdown part writes `**bold**` and `*italic*`, and `***both***` for
  bold italic. The HTML record (`<!-- write_on … -->`) writes `<strong>` and `<em>`.
- **Opening a file.** Write On reads `**…**` and `*…*` in a plain Markdown file, and
  `<strong>`, `<b>`, `<em>` and `<i>` in the HTML record. It does not read `_` or `__` as
  markers, because it never writes them, and an open and a save must give the same
  Markdown back.
- **Copy and paste inside Write On** keep bold and italic. Paste from other apps stays plain
  text, as today.

## Non-goals

- Underline. Underline already means "this word has alternatives", and the Lab uses red
  underlines. Markdown has no underline either.
- Other Markdown: links, lists, code, strikethrough.
- Formatting in the Overflow panel, which is a plain text field.
- Bold and italic in Post to X. X has no formatting, so the post drops it.

## Anti-goals

- Asterisks in the words. Word counts, AI alternatives, Trim, the Lab and Post to X must
  see only the words, never `*` or `**`.
- Changing a file on open. Opening and saving a file without edits must give the same
  Markdown back, as it does today.
- Losing formatting through undo, redo, ghosting, reviving or grouping. (For alternatives,
  see the decision below on a group's marks.)

## Constraints

- **The document model.** A block holds runs: `{ text, vid?, ghost? }`
  (`web/src/doc/format.js`, `web/src/doc/blocks.js`). Bold and italic become two more run
  marks: `bold?` and `italic?`. Every place that compares or merges marks must include
  them: `sameMarks`, `makeRun`, `run`, `sameBlock`, and `blockKey` in
  `web/src/editor/dom.js`.
- **The page.** `runsToHtml` writes `<strong>` and `<em>` inside the ghost and group spans.
  `htmlToBlocks` reads them back. The page and the saved HTML record use the same shape,
  as they do today.
- **Plain Markdown files.** A document with no groups and no ghost runs is saved as plain
  Markdown, with no HTML record. So a bold word must come back from the Markdown alone.
- **Literal asterisks.** A literal `*` in the text that a reader would take as a marker is
  saved as `\*`, and read back as `*`. A `*` that cannot be a marker, such as in `5 * 3`,
  stays as it is. A `\` is an escape only before `*`. A marker opens before a character
  that is not a space and closes after one, as CommonMark's rules for `*` say. A smaller
  subset is fine if the round-trip tests pass.
- **Files with an HTML record from 1.x.** `parse()` in `format.js` keeps the record only
  when the record's Markdown matches the file text. A 1.x record holds `*word*` as literal
  text, and the new writer escapes it, so the two would not match. Then the app would say
  "The text was changed outside Write On" for a file that nobody changed. So `parse()`
  also accepts the record when it matches the text that the 1.x writer gives: no markers
  and no escapes. Then the record wins, and its asterisks stay literal.
- **Older plain files.** A plain Markdown file from 1.x with `*word*` in it now opens with the word
  in italic. The text is all there, so this is not a major change by the Versions rule.
  `CHANGELOG.md` says so under "Unreleased".
- **Headings** are bold already. Bold in a heading is kept in the file but looks the same.
  Italic in a heading shows.

## Approaches

- **A. Run marks, asterisks hidden. Picked.** Bold and italic are marks on runs, beside
  ghost and group. Markdown is only the file format and a way to type. This matches how
  headings work, and it keeps every word-based feature unchanged.
- **B. Asterisks kept in the text and styled**, as in iA Writer. This needs fewer model
  changes. But the asterisks become part of the words for word counts, AI alternatives,
  Trim and Post to X, and an alternative group can cross a marker. Not picked.
- **C. The browser's own bold command** (`execCommand`). The editor rebuilds each paragraph
  from its model, so this formatting is lost at the next edit. Not considered further.

## Decisions the builder should know were Claude's calls

- Ctrl+B and Ctrl+I as well as Cmd+B and Cmd+I.
- A shortcut with no selection acts on the word at the caret. It does not set a style for
  the next text you type.
- Text typed at the end of a bold run continues bold, as the browser does inside
  `<strong>`. Text typed after a space that follows a bold run is plain.
- An alternative or an AI rewrite that replaces a group's text takes the marks of the
  group's first character. Variants stay plain strings in `model.js` and in the record's
  `groups`. So a group that is all bold stays bold through every variant, but bold on part
  of a group is lost when another variant shows. This is rare, and marks for each variant
  would change the group shape, the panel and AI alternatives.
- Only `*` and `**` are read and written. `_` stays literal text.
- The record wins over the Markdown for a 1.x file with literal asterisks (see
  Constraints).
- Typing `**` conversion happens only on typing, never on load or paste.

## Left to the builder

- How copy and paste carry the marks inside Write On, for example a private clipboard type
  beside `text/plain`.
- Where the typing conversion lives: in `editor.js` input handling, or in `blocks.js` with
  the heading conversion.
- The menu item titles and the Format menu's place in `Sources/WriteOn/MainMenu.swift`.
- Unit tests in `tests/unit/` for the model and the file format, and a UI scenario in
  `tests/ui/` for the shortcuts and the typing conversion.
