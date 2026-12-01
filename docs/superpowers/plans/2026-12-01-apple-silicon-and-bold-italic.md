# Apple Silicon Only, and Bold and Italic: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Write On for Apple silicon only, and let the writer make text bold or italic.

**Architecture:** Task 1 removes the second build pass and the Intel test path. Tasks 2 to 5
add `bold` and `italic` as run marks beside `vid` and `ghost`. The page and the HTML record
show them as `<strong>` and `<em>`. The Markdown part of the file shows them as `**` and `*`.

**Tech Stack:** Plain ES modules (no packages), Node's test runner, Swift/AppKit, bash.

**Specs:** `docs/superpowers/specs/2026-11-30-apple-silicon-only-design.md`,
`docs/superpowers/specs/2026-11-30-bold-italic-design.md`

## Global Constraints

- American spelling, and Simplified Technical English in comments, docs and commit messages.
- The minimum macOS stays at 13.
- The next release is 2.0.0. Do not run `scripts/release.sh` in this plan.
- No npm packages. Unit tests: `npm test`. Everything: `scripts/check.sh`, which must end
  `check: all green`.
- Underline is out of scope. Only `*` and `**` are read and written. `_` stays literal.
- Commit messages follow the repository's style: one plain sentence, no `feat:` prefix.

## Review Focus

1. A document with bold text and no groups is saved as plain Markdown, with no record.
   It must open again with the same bold. Test: `format.test.js` round trip, Task 4.
2. A literal `*word*` typed before 1.x, in a file with an HTML record, must open without
   the "changed outside Write On" note. Test: `format.test.js`, Task 4.
3. Ghosting, grouping, showing a variant and undo keep bold and italic. Tests:
   `blocks.test.js`, Task 2.
4. `5 * 3 * 2` and `snake*case` stay literal through typing, saving and opening. Tests:
   Tasks 2 and 4.
5. Post to X, word counts and suggested file names see no asterisks. Test: `plainText`
   and `suggestedName` in `format.test.js`, Task 4.

---

### Task 1: Apple silicon only

**Files:**
- Modify: `scripts/build-app.sh`, `scripts/ui-test.sh:88-92`, `scripts/package.sh:41`,
  `scripts/release-notes.sh:52`, `.github/workflows/release.yml:76-98`,
  `Sources/WriteOn/UITestHarness.swift:81-96,262-267`, `tests/ui/smoke.js:48-52`
- Modify docs: `README.md` (lines 41-43, 349-351, 553-555, Versions rule, the package.sh
  paragraph that says "both halves"), `CONTRIBUTING.md:27,63-68`,
  `.github/ISSUE_TEMPLATE/bug_report.md:23`, `docs/architecture.html:825`, `CHANGELOG.md`

- [ ] **Step 1:** In `smoke.js`, assert `t.equal(outside.architectures, ['arm64'], 'the app is built for Apple silicon only')`. Delete the `askedFor` line.
- [ ] **Step 2:** Run `scripts/ui-test.sh smoke` against the current build. Expected: FAIL on the architectures line.
- [ ] **Step 3:** `build-app.sh`: one `swift build --arch arm64`, scratch path `.build/arm64`. Copy the executable; no `lipo`.
- [ ] **Step 4:** Remove `WRITEON_ARCH` from `ui-test.sh`, `release.yml` (the Rosetta block and `half`), and the harness (`runningAs`, `askedFor`). Keep `architectures`.
- [ ] **Step 5:** `package.sh:41` checks `lipo -archs` equals `arm64`, message "the app is not for Apple silicon only". `release-notes.sh`: "The app runs on Apple silicon Macs with macOS 13 or later."
- [ ] **Step 6:** Docs. README: Apple silicon only; Versions: "or a kind of Mac" next to "a newer macOS". CHANGELOG under Unreleased: Write On runs on Apple silicon only; an Intel Mac with 1.x must not install 2.0, because Check for Updates installs it and it does not open.
- [ ] **Step 7:** Run `scripts/build-app.sh && lipo -archs build/Write_On.app/Contents/MacOS/WriteOn && scripts/ui-test.sh smoke`. Expected: `arm64`, then `PASS smoke`.
- [ ] **Step 8:** `grep -rn 'x86_64\|WRITEON_ARCH\|universal' --exclude-dir=.build --exclude-dir=build --exclude-dir=superpowers .` finds nothing left but history notes.
- [ ] **Step 9:** Commit: "Build for Apple silicon only".

### Task 2: Bold and italic marks in the model

**Files:**
- Modify: `web/src/doc/blocks.js`, `web/src/doc/text.js` (no change expected; `wordAt` is reused)
- Test: `tests/unit/blocks.test.js`

**Interfaces:**
- Produces: runs may carry `bold: true` and `italic: true`. `run(text, marks)` copies
  `vid`, `ghost`, `bold`, `italic` from `marks`.
- Produces: `markPlan(blocks, selection, mark) -> { start, end, on } | null`. `mark` is
  `'bold'` or `'italic'`. A collapsed selection becomes the word at the caret (`wordAt`).
  `on` is false only when every character in the range already has the mark. Null when
  there is no word and no selection, or the range has only whitespace.
- Produces: `setMark(blocks, start, end, mark, on) -> blocks`.
- Produces: `typedEmphasis(blocks, pos) -> { blocks, caret } | null`. It looks at the text
  before `pos.offset` in one block. Bold: `(^|[\s(\["'“‘])\*\*([^\s*](?:[^*]*[^\s*])?)\*\*$`.
  Italic: the same with single `*`, and the opener not preceded by `*`. It removes the
  markers, sets the mark on the content, and moves the caret back by the removed length.

- [ ] **Step 1: Write failing tests** in `blocks.test.js`:
  - `markPlan` on a caret in "one two" at offset 5 gives `{start:{0,4}, end:{0,7}, on:true}`; when "two" is already bold, `on:false`.
  - `setMark` then `setGhost` over the same word keeps `bold: true` and adds `ghost: true`.
  - `wrapInline`, `clearGroup`, `normalizeBlocks` keep `bold` and `italic` on their runs.
  - `setGroupText` gives the new text the marks of the group's first character.
  - `insertText` at the end of a bold run gives bold text; at the start of a block before a bold run gives bold text.
  - `typedEmphasis` on "say **hi**" at the end gives text "say hi", "hi" bold, caret 6.
  - `typedEmphasis` on "a *b*" gives "a b" with "b" italic; on "**hi*" gives null; on "5 * 3 *" gives null; on "snake*case*" gives null.
- [ ] **Step 2:** Run `npm test`. Expected: the new tests fail.
- [ ] **Step 3:** Implement. `sameMarks`, `marksOf`, `sameBlock` and `run` include `bold` and `italic`. `marksAt` on a boundary takes `bold`/`italic` from the run on the left, or from the run on the right at offset 0. `setGhost`, `wrapInline`, `setBlockGroup`, `clearGroup`, `normalizeBlocks` pass `{ ...piece, … }` to `run`. `atMarkedEdge` is unchanged.
- [ ] **Step 4:** Run `npm test`. Expected: all pass.
- [ ] **Step 5:** Commit: "Add bold and italic as marks on text".

### Task 3: Bold and italic in the page and the HTML record

**Files:**
- Modify: `web/src/doc/format.js` (`htmlToBlocks`, `runsToHtml`, `sameMarks`, `makeRun`),
  `web/src/editor/dom.js` (`readBlock`, `isTidy`), `web/styles/base.css`, `scripts/fetch-fonts.sh`
- Add: `web/fonts/IBMPlexMono-Italic.woff2`, `web/fonts/IBMPlexMono-BoldItalic.woff2`
- Test: `tests/unit/format.test.js`

**Interfaces:**
- Produces: `runsToHtml` writes `<strong>` then `<em>` directly around each run's escaped
  text, inside the ghost and group spans. `htmlToBlocks` reads `strong`/`b` as bold and
  `em`/`i` as italic, with a stack for each, as it does for spans.

- [ ] **Step 1: Write failing tests:** `htmlToBlocks('<p>a <strong>b</strong> <em><b>c</b></em></p>')` gives runs `a `, `b` bold, ` `, `c` bold italic. `blocksToHtml` of that gives `<p>a <strong>b</strong> <strong><em>c</em></strong></p>`. A bold run inside a group inside a ghost span reads back the same.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement in `format.js`. In `dom.js`, `readBlock` reads `STRONG`/`B`/`EM`/`I` ancestors, and `isTidy` accepts `STRONG` and `EM` with no attributes.
- [ ] **Step 4:** Fonts. Add both files to `fetch-fonts.sh` from `$PLEX/fonts/complete/woff2/`, with their SHA-256. Add two `@font-face` rules (`font-style: italic`, weights 400 and 700).
- [ ] **Step 5:** Run `npm test`. Expected: all pass.
- [ ] **Step 6:** Commit: "Show bold and italic in the page, and keep them in the file's record".

### Task 4: Bold and italic in the Markdown

**Files:**
- Modify: `web/src/doc/format.js` (`blockText`, `blockToLine`, `blocksToMarkdown`,
  `markdownToBlocks`, `layout`, `parse`)
- Test: `tests/unit/format.test.js`

**Interfaces:**
- Produces: `blocksToMarkdown(blocks, { marks = true } = {})`. With `marks: false` it gives
  the text as 1.x wrote it. `plainText` never writes markers.
- Produces: `markdownToBlocks(markdown)` reads `*`, `**` and `***` delimiter runs with
  CommonMark's flanking rules, and `\*` as a literal `*`.

- [ ] **Step 1: Write failing tests:**
  - Round trip: for each of `**bold**`, `*it*`, `***both***`, `a **b *c***`, `# **Title**`, `5 * 3 * 2`, `footnote*`, `\*word\*`, `serialize` of the parsed state gives the same text back.
  - A run with literal text `*word*` is written as `\*word\*`, and reads back literal.
  - A bold run with spaces at its edges, `"bold "`, is written `**bold** `.
  - `serialize` of a document with a bold word and no groups has no `<!-- write_on` comment.
  - A 1.x file: Markdown `*word*` plus a record whose html is `<p>*word*</p>` and one group: `parse` gives `note: null`, and the text keeps literal asterisks.
  - `plainText` and `suggestedName` of `# **Big** idea` give `Big idea` with no `*`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Writer. Per block: emit markers at each change of bold/italic, closing inner first. Move spaces at a styled stretch's edges outside the markers. Try the text with no escapes first. If `markdownToBlocks` of that line does not give the same runs (text, bold, italic), escape every `*` in the text that has a non-space next to it.
- [ ] **Step 4:** Reader: scan for `\*` and `*` delimiter runs, then match closers to openers with a stack (CommonMark's process emphasis, `*` only).
- [ ] **Step 5:** `layout`: when a block has bold or italic, `plain` also needs `sameBlocks(markdownToBlocks(body), blocks)`. `parse`: accept the record also when `blocksToMarkdown(recorded, { marks: false })` matches the text.
- [ ] **Step 6:** Run `npm test`. Expected: all pass.
- [ ] **Step 7:** Commit: "Save bold and italic as Markdown, and read them back".

### Task 5: Shortcuts, typing, menu, copy and paste

**Files:**
- Create: `web/src/features/emphasis.js`; `tests/ui/emphasis.js`
- Modify: `web/src/ui.js` or wherever `initGhost` is called; `web/src/features/shortcuts.js`;
  `web/src/editor/editor.js` (`syncFromDom`, `replace`, `onCopy`, `onPaste`);
  `Sources/WriteOn/MainMenu.swift`; `web/styles/editor.css` if headings need `em` styling;
  `README.md`; `CHANGELOG.md`

**Interfaces:**
- Consumes: `markPlan`, `setMark`, `typedEmphasis` (Task 2).
- Produces: commands `'bold'` and `'italic'`, enabled when `markPlan` is not null.

- [ ] **Step 1:** Write `tests/ui/emphasis.js` (see `tests/ui/ghost.js` for the harness): Ctrl+B on a caret in a word makes it bold, again makes it plain. Ctrl+I likewise. Cmd+B through the menu item runs once, not twice. Typing `**hi**` gives bold "hi" with no asterisks, and undo brings back the typed text. Copy a bold word and paste it: it is bold. Save and open: still bold.
- [ ] **Step 2:** Run `scripts/ui-test.sh emphasis --ai mock`. Expected: FAIL.
- [ ] **Step 3:** `emphasis.js` registers both commands like `features/ghost.js`, keeping the selection. `SHORTCUTS` gets `Ctrl+B` "Bold" and `Ctrl+I` "Italic" with `feature: true`. The Format menu goes between Edit and View: "Bold" Cmd+B, "Italic" Cmd+I.
- [ ] **Step 4:** `editor.js`: after `syncFromDom` reads a typed change (`key === 'type'`, collapsed caret, the character before it is `*`), apply `typedEmphasis` before normalizing. Do the same in `replace` when `coalesceKey === 'type'`.
- [ ] **Step 5:** Copy writes `text/plain` as today and also `application/x-write-on` with the selected runs as JSON. Paste uses that type when it is there and its runs are valid; else plain text as today.
- [ ] **Step 6:** README: the shortcuts and the typing rule. CHANGELOG: bold and italic, and that a 1.x plain file with `*word*` now opens with the word in italic.
- [ ] **Step 7:** Run `scripts/check.sh`. Expected: `check: all green`.
- [ ] **Step 8:** Commit: "Bold and italic, with shortcuts and Markdown typing".
