# shared

What all CheckThat clients must agree on, in one place.

- [`sync.md`](sync.md) – the sync protocol: endpoints, records and the rules every client follows.
- [`logic-cases.json`](logic-cases.json) – about 1,100 calls of the shared rules with the answers
  `logic.js` gives (computed in the zone `Europe/Prague`). Generated, don't edit by hand:

  ```
  node desktop/tests/logic-cases.mjs > shared/logic-cases.json
  ```

| Client | Rules | Checked against the cases |
| --- | --- | --- |
| Plasma, GNOME, Cinnamon | `desktop/plasmoid/contents/code/logic.js` (the source of the cases) | `desktop/tests/logic-cases.test.mjs` (the file matches `logic.js`), `logic-variants.test.mjs` (the GNOME ES module and the Cinnamon script) |
| Windows | `windows/CheckThat.Core/Rules.cs` | `windows/CheckThat.Core.Tests/SharedCasesTest.cs`: every case |
| Android | `android/app/src/main/java/cz/checkthat/logic/` | `android/app/src/test/java/cz/checkthat/logic/SharedCasesTest.kt`: the sync, repeat and countdown rules the app has (not the desktop's labels and forms) |

A change of a shared rule: change `logic.js`, regenerate the cases, then make `Rules.cs` and the
Kotlin rules give the same answers (their tests say where they differ).
