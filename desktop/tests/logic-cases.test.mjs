// shared/logic-cases.json (the rules every widget shares) still matches logic.js.
// After a deliberate change: node desktop/tests/logic-cases.mjs > shared/logic-cases.json
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { build } from "./logic-cases.mjs";

test("the shared cases match logic.js", () => {
    const saved = JSON.parse(readFileSync(new URL("../../shared/logic-cases.json", import.meta.url), "utf8"));
    const fresh = build();
    assert.equal(saved.cases.length, fresh.cases.length, "regenerate shared/logic-cases.json");
    fresh.cases.forEach((c, i) => assert.deepEqual(saved.cases[i], c, `case ${i}: ${c.fn}`));
});

test("every app's texts are generated from shared/i18n, and every translation is complete", () => {
    const result = spawnSync(process.execPath, [fileURLToPath(new URL("../../shared/i18n/generate.mjs", import.meta.url)), "--check"],
        { encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
});
