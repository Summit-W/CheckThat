// The plural rules of shared/i18n/rules.mjs (and their copies in logic.js, Texts.cs and
// Texts.kt, which the platform tests check against logic-cases.json) are CLDR's.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLURAL_RULES, ORDINAL_RULES, CLDR_ORDINALS } from "./rules.mjs";

const codes = JSON.parse(readFileSync(new URL("./languages.json", import.meta.url), "utf8"));
const locale = (code) => JSON.parse(readFileSync(new URL(`./${code}.json`, import.meta.url), "utf8")).locale;

test("every language's plural rule gives CLDR's category for 0–1000", () => {
    for (const code of codes) {
        const cldr = new Intl.PluralRules(locale(code).tag);
        const rule = PLURAL_RULES[locale(code).plural];
        for (let n = 0; n <= 1000; n++) {
            // CLDR's "many" for whole numbers of a million and more (French, Italian…) never comes up here
            assert.equal(rule(n), cldr.select(n), `${code} ${n}`);
        }
    }
});

test("the ordinal rules taken from CLDR are CLDR's", () => {
    for (const code of codes) {
        const id = locale(code).ordinal;
        if (!CLDR_ORDINALS.includes(id))
            continue;
        const cldr = new Intl.PluralRules(locale(code).tag, { type: "ordinal" });
        for (let n = 1; n <= 1000; n++)
            assert.equal(ORDINAL_RULES[id](n), cldr.select(n), `${code} ${n}`);
    }
});

test("logic.js picks the same plural forms", async () => {
    const { default: vm } = await import("node:vm");
    const source = readFileSync(new URL("../../desktop/plasmoid/contents/code/logic.js", import.meta.url), "utf8")
        .replace(/^\.pragma library\s*$/m, "");
    const L = {};
    vm.runInNewContext(source, L);
    for (const [id, rule] of Object.entries(PLURAL_RULES))
        for (let n = 0; n <= 1000; n++)
            assert.equal(L.pluralCategory(id, n), rule(n), `${id} ${n}`);
});
