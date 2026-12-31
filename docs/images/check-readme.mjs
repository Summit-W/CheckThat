// Compares what README.md says with the sources and checks the links and anchors of every guide:
//
//   node docs/images/check-readme.mjs [--windows-memory <MB measured by CI>]
//   node docs/images/check-readme.mjs --compose        (prints the example of docker-compose.yml)
//
// What it cannot know (new or removed features) is left to a person. Runs in CI and in prepare-release.yml.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const read = file => readFileSync(path.join(ROOT, file), "utf8");
const found = (file, pattern) => pattern.exec(read(file))?.[1] ?? "(not found)";
const readme = read("README.md");
const compose = /```yaml\n(services:[\s\S]*?)```/.exec(readme)?.[1] ?? "";

if (process.argv.includes("--compose")) {
    process.stdout.write(compose);
    process.exit();
}

const wrong = [];
const says = (text, source) => readme.includes(text) || wrong.push(`README.md does not say "${text}" (${source})`);

// ── requirements and numbers ─────────────────────────────────
const sdk = found("android/app/build.gradle.kts", /minSdk = (\d+)/);
says(`Android ${{ 31: 12, 32: "12L", 33: 13, 34: 14, 35: 15, 36: 16, 37: 17 }[sdk] ?? `(unknown minSdk ${sdk})`} or newer`, "android/app/build.gradle.kts");
says(`Plasma ${parseInt(found("desktop/plasmoid/metadata.json", /"X-Plasma-API-Minimum-Version": "([\d.]+)"/))} or newer`, "desktop/plasmoid/metadata.json");
says(`GNOME ${Math.min(...JSON.parse(read("desktop/gnome/metadata.json"))["shell-version"])} or newer`, "desktop/gnome/metadata.json");
says(`Cinnamon ${parseInt(JSON.parse(read("desktop/cinnamon/metadata.json"))["cinnamon-version"][0])} or newer`, "desktop/cinnamon/metadata.json");
const build = found("windows/CheckThat/CheckThat.csproj", /<TargetPlatformMinVersion>10\.0\.(\d+)/);
says(`${{ 17763: "Windows 10 (1809)", 19041: "Windows 10 (2004)", 19045: "Windows 10 (22H2)", 22000: "Windows 11" }[build] ?? `(unknown build ${build})`} or newer`, "windows/CheckThat/CheckThat.csproj");
says(`${Object.keys(JSON.parse(read("shared/i18n/languages.json"))).length} European languages`, "shared/i18n/languages.json");
says(`with ${found("server/mirror.go", /kept for (\d+) days/)} days of history`, "server/mirror.go");

const at = process.argv.indexOf("--windows-memory");
if (at > 0) {
    const measured = Number(process.argv[at + 1]), said = Number(/\*\*Windows widget\*\*.*?(\d+) MB/.exec(readme)?.[1]);
    if (!(measured > 0) || !(measured <= said * 1.05 && measured > said * 0.85))
        wrong.push(`README.md says ${said} MB for the Windows widget, CI measured ${process.argv[at + 1]} MB`);
}

// ── the example of docker-compose.yml: every line of it is in the full file, only the zone is the reader's own ──
const plain = text => text.split("\n").map(line => line.replace(/\s+#.*$/, "").replace(/^\s*#.*$/, "").trim()).filter(Boolean);
const full = new Set(plain(read("deploy/docker-compose.yml")));
if (!compose)
    wrong.push("README.md has no example of docker-compose.yml");
for (const line of plain(compose)) {
    if (!full.has(line) && !line.startsWith("TZ:"))
        wrong.push(`the example of docker-compose.yml in README.md differs from deploy/docker-compose.yml: ${line}`);
}

// ── links and anchors in the guides ──────────────────────────
const guides = execFileSync("git", ["ls-files", "*.md"], { cwd: ROOT, encoding: "utf8" }).split("\n").filter(file => file && !/^(docs\/(archiv|design)|CLAUDE)/.test(file));
const anchors = file => new Set([...read(file).replace(/```[\s\S]*?```/g, "").matchAll(/^#+ +(.+)$/gm)].map(([, title]) =>
    title.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").toLowerCase().replace(/[^\p{L}\p{N}\p{M}\- _]/gu, "").replace(/ /g, "-")));
for (const file of guides) {
    const text = read(file).replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");
    for (const [, inText, inTag] of text.matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)) {
        const link = inText ?? inTag;
        if (/^[a-z]+:/.test(link))
            continue;
        const [to, anchor] = link.split("#"), target = to ? path.join(path.dirname(file), decodeURI(to)) : file;
        if (!existsSync(path.join(ROOT, target)))
            wrong.push(`${file}: ${link} does not exist`);
        else if (anchor && statSync(path.join(ROOT, target)).isFile() && !anchors(target).has(decodeURI(anchor)))
            wrong.push(`${file}: ${link}: no such heading`);
    }
}

for (const one of wrong)
    console.log(`${process.env.GITHUB_ACTIONS ? "::error::" : ""}${one}`);
process.exitCode = wrong.length ? 1 : 0;
