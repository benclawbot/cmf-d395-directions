# What was verified

Cloud Linux, Node 24, Python 3.12, OpenJDK 21. No hardware present. The following tests ran on the staged project rather than inferring success from the pre-existing packages:

- Five scan/filter/privacy fixture tests passed, including a simulated discovery call, Gen 2 exclusion, redaction, multiple matches and no matching names. Demo fixture ran without any radio dependency.
- Two Node tests passed through a real localhost HTTP server, including stale cue expiry, duplicate updates, reconnect and the renderer; also tested cue-sheet distance/progression.
- Sender and watch scripts ran in independent mocked DOM contexts, with 11 transition checks and canvas drawing calls.
- 51 Java parser, filtering and framing assertions passed. Java test client sent right 140 m and left 120 m through the localhost HTTP bridge; the renderer drew the correct glyphs and cleared on stop.
- Virtual Bluetooth integration passed with the pinned Bumble: two in-memory controllers delivered left 350 m, straight 210 m, right 78 m, arrival, then left 52 m after reconnect. The test checked the actual displayed glyphs. No radio involved.
- The optional Playwright Chromium smoke did not run in this pass: the cloud system browser wrapper had no Chromium executable behind it. The mocked-UI tests above did run; they are not a substitute for a Windows phone/watch or browser test.

**Not verified on physical devices:** Windows Bluetooth adapter, D395 advertisements, Android notification callbacks, phone USB or production Maps cues. Real-watch receipt/display and crown launcher integration aren't implemented. A host result is not a hardware pass.
