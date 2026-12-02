// fixtures/logic-cases.json (the rules every widget shares) still matches logic.js.
// After a deliberate change: node desktop/tests/logic-cases.mjs > desktop/tests/fixtures/logic-cases.json
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { build } from "./logic-cases.mjs";

test("the shared cases match logic.js", () => {
    const saved = JSON.parse(readFileSync(new URL("fixtures/logic-cases.json", import.meta.url), "utf8"));
    const fresh = build();
    assert.equal(saved.cases.length, fresh.cases.length, "regenerate fixtures/logic-cases.json");
    fresh.cases.forEach((c, i) => assert.deepEqual(saved.cases[i], c, `case ${i}: ${c.fn}`));
});

test("the Windows widget's texts are those of logic.js", async () => {
    const { textsSource } = await import("../../windows/tools/texts.mjs");
    const saved = readFileSync(new URL("../../windows/CheckThat.Core/Texts.g.cs", import.meta.url), "utf8");
    assert.equal(saved, textsSource(), "run: node windows/tools/texts.mjs > windows/CheckThat.Core/Texts.g.cs");
});
