// Draws the pictures of the main page from the screenshots CI took (android/…/ShowcaseTest.kt,
// desktop/tests/showcase.py and the Windows job), so that they can be made again when the look changes:
//
//   node docs/images/render.mjs <folder with the screenshots>
//
// Writes docs/screenshots/, docs/images/{showcase,social,icon}.png and the F-Droid pictures in fastlane/. A picture
// is replaced only when the difference can be seen; the changed ones are printed. Needs Node 22 and Chrome
// (CHROME: its path) with Noto Sans.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const GREEN = "#0f4a3c", ORANGE = "#ff8250";
const PHONE = ["agenda", "calendar", "countdowns", "new"];  // (the form only for F-Droid)
const WIDGETS = [["plasma", "KDE Plasma", "kde-plasma"], ["gnome", "GNOME", "gnome"], ["cinnamon", "Cinnamon", "cinnamon"], ["windows", "Windows", "windows"]];

const LOGO = (style, hole = GREEN) => `<svg viewBox="3.4 3.4 17.2 17.2" style="${style}"><circle cx="12" cy="12" r="8.6" fill="${ORANGE}"/>` +
    `<path d="M11.6 7.9V12.3H23" fill="none" stroke="${hole}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// ── PNG files, enough to compare two of ours ─────────────────

export function size(file) {
    const png = readFileSync(file);
    return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

// {width, height, pixels: RGBA}; 8 bits per channel, not interlaced
export function decode(png) {
    let width, height, channels, at = 8;
    const data = [];
    while (at < png.length) {
        const length = png.readUInt32BE(at), kind = png.toString("latin1", at + 4, at + 8), body = png.subarray(at + 8, at + 8 + length);
        if (kind === "IHDR") {
            [width, height] = [body.readUInt32BE(0), body.readUInt32BE(4)];
            channels = { 2: 3, 6: 4 }[body[9]];
            if (body[8] !== 8 || !channels || body[12] !== 0)
                throw new Error("a PNG of another kind");
        } else if (kind === "IDAT") {
            data.push(body);
        }
        at += length + 12;
    }
    const raw = inflateSync(Buffer.concat(data)), stride = width * channels;
    const pixels = Buffer.alloc(width * height * 4, 255);
    let line = Buffer.alloc(stride), above = Buffer.alloc(stride);
    for (let y = 0; y < height; y++) {
        const filter = raw[y * (stride + 1)];
        for (let x = 0; x < stride; x++) {
            const left = x >= channels ? line[x - channels] : 0, up = above[x], corner = x >= channels ? above[x - channels] : 0;
            const p = left + up - corner, a = Math.abs(p - left), b = Math.abs(p - up), c = Math.abs(p - corner);
            const guess = [0, left, up, (left + up) >> 1, a <= b && a <= c ? left : b <= c ? up : corner][filter];
            line[x] = raw[y * (stride + 1) + 1 + x] + guess;
        }
        for (let x = 0; x < width; x++)
            line.copy(pixels, (y * width + x) * 4, x * channels, (x + 1) * channels);
        [line, above] = [above, line];
    }
    return { width, height, pixels };
}

// Two runs of the same code differ at most in the smoothing of edges: single pixels, by a little.
// Seen is a pixel that differs clearly; more than one in 20 000 of those is another picture.
const CLEAR = 48, SHARE = 1 / 20000;

const HEAD = 26;  // the size and the kind of the file

export function differ(one, other) {
    if (!one.subarray(0, HEAD).equals(other.subarray(0, HEAD)))
        return true;
    const [a, b] = [decode(one), decode(other)];
    let seen = 0;
    for (let i = 0; i < a.pixels.length; i += 4) {
        const [p, q] = [a.pixels[i + 3], b.pixels[i + 3]];
        let most = Math.abs(p - q);
        for (let c = 0; c < 3; c++)  // (what is transparent has no colour)
            most = Math.max(most, Math.abs(a.pixels[i + c] * p - b.pixels[i + c] * q) / 255);
        if (most > CLEAR)
            seen++;
    }
    return seen > a.width * a.height * SHARE;
}

// ── drawing in Chrome ────────────────────────────────────────

function chromePath() {
    const found = [process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(file => file && existsSync(file));
    if (!found)
        throw new Error("Chrome was not found; set CHROME to its path");
    return found;
}

async function withChrome(work) {
    const home = mkdtempSync(path.join(tmpdir(), "checkthat-render-"));
    const chrome = spawn(chromePath(), ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
        "--force-color-profile=srgb", "--remote-debugging-port=0", `--user-data-dir=${home}/profile`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
    try {
        const browser = await new Promise((resolve, reject) => {
            let said = "";
            chrome.stderr.on("data", part => {
                const address = /ws:\/\/\S+/.exec(said += part);
                if (address)
                    resolve(address[0]);
            });
            chrome.on("exit", () => reject(new Error(`Chrome ended: ${said}`)));
        });
        const pages = await (await fetch(`http://${new URL(browser).host}/json`)).json();
        const socket = new WebSocket(pages.find(page => page.type === "page").webSocketDebuggerUrl);
        await new Promise(resolve => socket.addEventListener("open", resolve, { once: true }));
        let last = 0;
        const waiting = new Map(), loads = [];
        socket.addEventListener("message", ({ data }) => {
            const message = JSON.parse(data);
            if (message.method === "Page.loadEventFired")
                loads.shift()?.();
            const answer = waiting.get(message.id);
            waiting.delete(message.id);
            if (answer)
                message.error ? answer.reject(new Error(message.error.message)) : answer.resolve(message.result);
        });
        const send = (method, params = {}) => new Promise((resolve, reject) => {
            waiting.set(++last, { resolve, reject });
            socket.send(JSON.stringify({ id: last, method, params }));
        });
        await send("Page.enable");
        await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
        await work(async (html, width, height, scale) => {
            const file = path.join(home, "page.html");
            writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;color:#fff;` +
                `font-family:"Noto Sans",sans-serif}img,svg{display:block}</style>${html}`);
            await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });
            const loaded = new Promise(resolve => loads.push(resolve));
            await send("Page.navigate", { url: pathToFileURL(file).href });
            await loaded;
            const missing = await send("Runtime.evaluate", { returnByValue: true, awaitPromise: true,
                expression: "document.fonts.ready.then(() => [...document.images].filter(i => !i.naturalWidth).map(i => i.src).join())" });
            if (missing.result.value)
                throw new Error(`not drawn: ${missing.result.value}`);
            const shot = await send("Page.captureScreenshot", { format: "png", optimizeForSpeed: false });
            return Buffer.from(shot.data, "base64");
        });
        socket.close();
    } finally {
        chrome.removeAllListeners("exit");
        const ended = new Promise(resolve => chrome.on("exit", resolve));
        chrome.kill();
        await ended;
        rmSync(home, { recursive: true, force: true, maxRetries: 5 });
    }
}

// ── the pictures ─────────────────────────────────────────────

const source = file => pathToFileURL(file).href;

const rounded = (file, width, height, radius) =>
    `<img src="${source(file)}" style="width:${width}px;height:${height}px;object-fit:cover;object-position:top;border-radius:${radius}px">`;

const phone = (agenda, style, width) => {
    const pad = width * 0.022;
    return `<div style="position:absolute;${style};width:${width}px;padding:${pad}px;background:#0c0d14;border-radius:${width * 0.1}px;` +
        `box-shadow:0 16px 40px rgba(4,24,18,.5)"><img src="${source(agenda)}" style="width:100%;border-radius:${width * 0.08}px"></div>`;
};

function showcase(shots) {
    const width = 180, title = 26, gap = 20, height = Math.round(width * shots.ratio);
    const cards = WIDGETS.map(([name, label, icon], i) => {
        const side = i < 2 ? "left" : "right", top = gap + (i % 2) * (gap + title + height);
        const mark = readFileSync(path.join(ROOT, `docs/images/os/${icon}.svg`), "utf8").replace(/fill="#[0-9a-f]{6}"/gi, 'fill="#ffffff"')
            .replace("<svg", '<svg style="width:17px;height:17px;flex:none"');
        return `<div style="position:absolute;${side}:40px;top:${top}px;width:${width}px">` +
            `<div style="display:flex;align-items:center;gap:7px;height:${title}px;padding-bottom:6px;font-size:14px;font-weight:600">${mark}<span>${label}</span></div>` +
            `<img src="${source(shots.widget(name))}" style="width:100%;filter:drop-shadow(0 8px 14px rgba(4,24,18,.45))"></div>`;
    });
    return `<div style="position:relative;width:844px;height:640px;overflow:hidden;background:${GREEN}">` +
        LOGO("position:absolute;left:173px;top:71px;width:498px;height:498px") + cards.join("") + phone(shots.phone("agenda"), "left:287px;top:28px", 270) + "</div>";
}

const social = shots => `<div style="position:relative;width:1280px;height:640px;overflow:hidden;background:${GREEN}">` +
    LOGO("position:absolute;left:700px;top:-110px;width:860px;height:860px") + LOGO("position:absolute;left:80px;top:72px;width:116px;height:116px") +
    `<div style="position:absolute;left:80px;bottom:70px;width:600px"><h1 style="margin:0 0 16px;font-size:92px;line-height:1.05;font-weight:700">CheckThat</h1>` +
    `<p style="margin:0 0 24px;font-size:32px;line-height:1.25;font-weight:600">Your data, your server<br>your CheckThat</p>` +
    `<p style="margin:0;font-size:22px;line-height:1.45;color:#ffd0bd">Lightweight, interplatform and selfhosted To-Do list solution</p></div>` +
    phone(shots.phone("agenda"), "left:850px;top:84px", 316) + "</div>";

async function main(folder) {
    const file = name => {
        const at = path.join(folder, name);
        if (!existsSync(at))
            throw new Error(`the screenshot ${name} is missing in ${folder}`);
        return at;
    };
    const out = name => path.join(ROOT, name);
    const changed = [];
    const write = (name, png) => {
        if (existsSync(out(name)) && !differ(readFileSync(out(name)), png))
            return;
        mkdirSync(path.dirname(out(name)), { recursive: true });
        writeFileSync(out(name), png);
        changed.push(name);
    };
    // All of the widgets have the same shape (or one of them was cut or didn't fit)
    const sizes = WIDGETS.map(([name]) => size(file(`${name}.png`)));
    const ratios = sizes.map(([w, h]) => h / w);
    if (Math.max(...ratios) - Math.min(...ratios) > 0.03)
        throw new Error(`the widgets' screenshots have different shapes: ${sizes.map(s => s.join("×")).join(", ")}`);
    await withChrome(async draw => {
        const [width, height] = [800, Math.round(800 * ratios[0])];
        for (const [i, [name]] of WIDGETS.entries()) {
            const { radius } = JSON.parse(readFileSync(file(`${name}.json`), "utf8"));
            write(`docs/screenshots/${name}.png`, await draw(rounded(file(`${name}.png`), width, height, radius * width / sizes[i][0]), width, height, 1));
        }
        for (const [i, name] of PHONE.entries()) {
            const [w, h] = size(file(`showcase-${name}.png`));
            if (name !== "new")
                write(`docs/screenshots/android-${name}.png`, await draw(rounded(file(`showcase-${name}.png`), w, h, 56), w, h, 1));
            write(`fastlane/metadata/android/en-US/images/phoneScreenshots/${i + 1}.png`, await draw(rounded(file(`showcase-${name}.png`), w, h, 0), w, h, 1));
        }
        const shots = { ratio: height / width, widget: name => out(`docs/screenshots/${name}.png`), phone: name => file(`showcase-${name}.png`) };
        write("docs/images/showcase.png", await draw(showcase(shots), 844, 640, 2));
        write("docs/images/social.png", await draw(social(shots), 1280, 640, 1));
        write("docs/images/icon.png", await draw(`<div style="width:192px;height:192px;border-radius:42px;background:${GREEN};padding:36px">${LOGO("width:120px;height:120px")}</div>`, 192, 192, 1));
    });
    const social_ = readFileSync(out("docs/images/social.png")).length;
    if (social_ > 1e6)
        throw new Error(`social.png has ${social_} bytes, GitHub takes 1 MB`);
    console.log(changed.join("\n"));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    if (!process.argv[2])
        throw new Error("node docs/images/render.mjs <folder with the screenshots>");
    await main(path.resolve(process.argv[2]));
}
