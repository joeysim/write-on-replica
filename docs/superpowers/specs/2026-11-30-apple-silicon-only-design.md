# Apple silicon only

Approved 2026-11-30. A small change.

## Intent

Apple is removing Intel support from macOS. Write On stops building for Intel and runs on
Apple silicon only. Each build then needs one pass, and the Intel test path goes away.

## Goals

- Build one executable, for `arm64` only.
- Remove the Intel test path: `WRITEON_ARCH`, the Rosetta step in the release workflow, and
  the `x86_64` code in the test harness.
- Make the checks say "Apple silicon only": `tests/ui/smoke.js` and `scripts/package.sh`.
- Make the docs say "Apple silicon only": README, CONTRIBUTING, release notes, the bug
  report template, and `docs/architecture.html`.

## Non-goals

- No change to the minimum macOS. It stays at macOS 13.
- No edits to the dated design and plan from 2026-10-11. They record what was true then.

## Constraints

- The README's Versions rule makes this a major change, because an Intel Mac stops
  working. The next release is 2.0.0. (Changed on 2026-12-01: the user chose 1.3.0, and
  the Versions text stays as it was.) The Versions text gets "or a kind of Mac" next to
  "a newer macOS".
- Check for Updates checks only the signature of an update, not its CPU type. An Intel Mac
  that runs 1.2.x installs 2.0.0, and 2.0.0 then does not open. The copies already out
  there cannot change. No Intel Mac has run the app, so the `CHANGELOG.md` line under
  "Unreleased" and the 2.0.0 release notes give a warning, and nothing more.

## Approaches

Only one way fits: build for `arm64` alone and delete the Intel path. A universal build
that nobody tests on Intel costs a second build pass and keeps an untested half.

## Left to the builder

- The build folder can stay at `.build/universal/arm64` or move. If it moves, delete the
  old folder from the instructions only, not from disk.
