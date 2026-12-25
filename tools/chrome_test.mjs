// The extension in a real Chrome without a window: APP=PATH CHROME=PATH node --test tools/chrome_test.mjs
// Chrome has a new profile, and every address leads to the pretend sites below. Takes a minute.
// Chrome's own releases no longer take --load-extension; "Chrome for Testing" does.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { ID } from "./try/framed.mjs";

const { APP, CHROME } = process.env;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "coven-chrome-"));
const profile = path.join(dir, "profile"), home = path.join(dir, "home");
const wait = ms => new Promise(done => setTimeout(done, ms));
const hosts = () => execFileSync("ps", ["-axo", "pid=,command="], { encoding: "utf8" }).split("\n").filter(l => l.includes(`${APP} chrome-extension://${ID}/`)).map(l => parseInt(l));
let chrome, site, port, before_us;

const video = (id, live) => `<script type="application/ld+json">${JSON.stringify({ embedUrl: `https://www.youtube.com/embed/${id}`, publication: live ? [{ isLiveBroadcast: true }] : undefined })}</script>`;

before(async () => {
  before_us = hosts();
  fs.mkdirSync(path.join(profile, "NativeMessagingHosts"), { recursive: true });
  fs.mkdirSync(home);
  fs.writeFileSync(path.join(profile, "NativeMessagingHosts/im.coven.browser.json"), JSON.stringify({ name: "im.coven.browser", description: "Coven", path: APP, type: "stdio", allowed_origins: [`chrome-extension://${ID}/`] }));
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=pretend", "-keyout", `${dir}/key.pem`, "-out", `${dir}/cert.pem`], { stdio: "ignore" });
  site = https.createServer({ key: fs.readFileSync(`${dir}/key.pem`), cert: fs.readFileSync(`${dir}/cert.pem`) }, (request, answer) => {
    const v = new URL(request.url, "https://x").searchParams.get("v");
    answer.setHeader("content-type", "text/html").end(`<!doctype html><title>pretend</title>${v ? video(v, v.startsWith("live")) : ""}`);
  });
  await new Promise(done => site.listen(0, "127.0.0.1", done));
  const extension = path.resolve(import.meta.dirname, "../extension");
  chrome = spawn(CHROME, ["--headless=new", `--user-data-dir=${profile}`, "--remote-debugging-port=0", "--no-first-run", "--ignore-certificate-errors", `--host-resolver-rules=MAP * 127.0.0.1:${site.address().port}, EXCLUDE 127.0.0.1`, `--disable-extensions-except=${extension}`, `--load-extension=${extension}`, "about:blank"], { stdio: ["ignore", "ignore", "pipe"], env: { ...process.env, COVEN_HOME: home } });
  port = await new Promise((done, fail) => { let said = ""; chrome.stderr.on("data", d => { said += d; const at = said.match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (at) done(at[1]); }); chrome.on("exit", () => fail(new Error(said))); });
});

after(async () => {
  chrome?.kill(); site?.close();
  await wait(1000);
  fs.rmSync(dir, { recursive: true, force: true });
});

const ask = what => fetch(`http://127.0.0.1:${port}/json/${what}`, { method: "PUT" });
const open = async address => (await ask(`new?${encodeURIComponent(address)}`)).json();
const show = tab => ask(`activate/${tab.id}`);
async function run(tab, code) {
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise(done => { socket.onopen = done; });
  socket.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: code } }));
  await new Promise(done => { socket.onmessage = done; });
  socket.close();
}

const told = () => { try { const { platform, name } = JSON.parse(fs.readFileSync(path.join(home, "browser.json"), "utf8")); return `${platform} ${name}`; } catch { return ""; } };
async function tells(what) {
  for (let i = 0; i < 50 && told() !== what; i++) await wait(100);
  assert.equal(told(), what);
}
const stays = async what => { await wait(1500); assert.equal(told(), what); };

test("the tab in front is told, on all three sites, by one program that ends with Chrome", async () => {
  const twitch = await open("https://www.twitch.tv/modded");
  await tells("twitch modded");
  const [program] = hosts().filter(p => !before_us.includes(p));
  assert.ok(program);
  await open("https://kick.com/Some-One");
  await tells("kick some-one");
  await show(twitch);
  await tells("twitch modded");
  await run(twitch, `history.pushState({}, "", "/other")`);
  await tells("twitch other");
  await run(twitch, `history.pushState({}, "", "/directory/following")`);
  await stays("twitch other");
  await open("https://example.com/www.twitch.tv/nobody");
  await stays("twitch other");

  const tube = await open("https://www.youtube.com/watch?v=live0000001");
  await tells("youtube watch?v=live0000001");
  await open("https://www.youtube.com/watch?v=over0000001");
  await stays("youtube watch?v=live0000001");
  await show(tube);
  // YouTube changes its own page: first the address, a moment later what it says of the video.
  await run(tube, `history.pushState({}, "", "/watch?v=live0000002"); document.dispatchEvent(new Event("yt-navigate-finish")); setTimeout(() => { document.querySelector("script").textContent = ${JSON.stringify(JSON.stringify({ embedUrl: "https://www.youtube.com/embed/live0000002", publication: [{ isLiveBroadcast: true }] }))}; }, 700)`);
  await tells("youtube watch?v=live0000002");

  // Chrome ends an extension's worker after 30 quiet seconds, but not while it talks to a program.
  await wait(35_000);
  assert.deepEqual(hosts().filter(p => !before_us.includes(p)), [program]);
  await show(twitch);
  await run(twitch, `history.pushState({}, "", "/modded")`);
  await tells("twitch modded");

  chrome.removeAllListeners("exit");
  chrome.kill();
  for (let i = 0; i < 50 && hosts().includes(program); i++) await wait(100);
  assert.ok(!hosts().includes(program));
});
