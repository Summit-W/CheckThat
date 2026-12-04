// The forms of logic.js other desktops load (packaging/logic-variant.sh): the ES module
// for GNOME Shell and the plain script for Cinnamon must give the same answers as
// logic.js itself, case by case (shared/logic-cases.json).
process.env.TZ = "Europe/Prague";

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import vm from "node:vm";
import { compute } from "./logic-cases.mjs";

const script = new URL("../packaging/logic-variant.sh", import.meta.url).pathname;
const variant = (kind) => execFileSync("sh", [script, kind], { encoding: "utf8" });
const saved = JSON.parse(readFileSync(new URL("../../shared/logic-cases.json", import.meta.url), "utf8"));

function sameAnswers(L) {
    saved.cases.forEach((c, i) => assert.deepEqual(compute(L, c), c.result, `case ${i}: ${c.fn}`));
}

test("the ES module (GNOME Shell) gives the answers of logic.js", async () => {
    const dir = mkdtempSync(join(tmpdir(), "checkthat-logic-"));
    const file = join(dir, "logic.js");
    writeFileSync(file, variant("es"));
    writeFileSync(join(dir, "package.json"), '{"type":"module"}');
    const L = await import(file);
    sameAnswers(L);
    // Everything logic.js defines at the top is exported
    const plain = {};
    vm.runInNewContext(variant("script"), plain);
    assert.deepEqual(Object.keys(L).sort(), Object.keys(plain).sort());
});

test("the plain script (Cinnamon) gives the answers of logic.js", () => {
    const L = {};
    vm.runInNewContext(variant("script"), L);
    assert.ok(!variant("script").includes(".pragma"));
    sameAnswers(L);
});
