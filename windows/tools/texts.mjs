// The Windows widget's texts come from TEXTS in the Plasma widget's logic.js, so
// both say the same in both languages. After changing TEXTS:
//
//   node windows/tools/texts.mjs > windows/CheckThat.Core/Texts.g.cs
//
// desktop/tests/logic-cases.test.mjs fails while the two differ.
import { readFileSync } from "node:fs";
import vm from "node:vm";

export function textsSource() {
    const source = readFileSync(new URL("../../desktop/plasmoid/contents/code/logic.js", import.meta.url), "utf8")
        .replace(/^\.pragma library\s*$/m, "");
    const L = {};
    vm.runInNewContext(source, L);
    const texts = JSON.parse(JSON.stringify(L.TEXTS));
    const q = (s) => JSON.stringify(s);
    const lines = [
        "// Generated from TEXTS in desktop/plasmoid/contents/code/logic.js by windows/tools/texts.mjs – don't edit by hand.",
        "namespace CheckThat.Core;",
        "",
        "public static partial class Texts",
        "{"
    ];
    for (const lang of ["cs", "en"]) {
        const name = lang[0].toUpperCase() + lang.slice(1);
        lines.push(`    static readonly Dictionary<string, string> ${name} = new()`, "    {");
        for (const [key, value] of Object.entries(texts[lang]))
            if (typeof value === "string")
                lines.push(`        [${q(key)}] = ${q(value)},`);
        lines.push("    };", `    static readonly Dictionary<string, string[]> ${name}Lists = new()`, "    {");
        for (const [key, value] of Object.entries(texts[lang]))
            if (Array.isArray(value))
                lines.push(`        [${q(key)}] = [${value.map(q).join(", ")}],`);
        lines.push("    };");
    }
    lines.push("}");
    return lines.join("\n") + "\n";
}

if (import.meta.url === `file://${process.argv[1]}`)
    process.stdout.write(textsSource());
