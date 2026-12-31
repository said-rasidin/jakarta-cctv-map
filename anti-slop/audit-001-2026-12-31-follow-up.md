# Anti-Slop UI audit 001 follow-up

Date: 2026-12-31  
Approved scope: all actionable findings from audit 001

## Applied fixes

- Finding 1: the map shell now uses the dynamic viewport height, the mobile control panel has a viewport-aware maximum height and internal scrolling, and it reserves bottom space while the monitor tray is visible.
- Finding 2: camera popup actions, map layout controls, viewer channel tabs, retry, and fullscreen actions now use 44px minimum touch targets.
- Finding 3: inputs, selects, and textareas now share the visible orange `focus-visible` indicator used by buttons, links, and summaries.
- Finding 5: blur was removed from the map layout control and monitor header. The remaining blur is limited to the map sidebar and viewer overlay where separation from map or video content is useful.
- Finding 6: the dynamically loaded map now has a loading state. Tile failures show an error message and a working retry action.
- Finding 7: map focus and monitor replacement scrolling respect `prefers-reduced-motion`.
- Finding 4: direct UTF-8 verification closed the original encoding concern without a source change.

## Verification

- `npm.cmd run lint` passed.
- `npm.cmd test -- --run` passed with 12 test files and 39 tests.
- `npm.cmd run build` passed with TypeScript checking and static page generation.
- `http://localhost:3000` returned HTTP 200 from the production server.

The project had no installed dependencies before verification, so `npm ci` was run from the existing lockfile. Its postinstall task refreshed the checked-in ONNX browser assets, but their Git content hashes match the repository versions.
