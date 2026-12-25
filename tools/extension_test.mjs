// Tests the browser extension's scripts: node tools/extension_test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import crypto from "node:crypto";
import { channelAt } from "../extension/channel.js";

const read = name => fs.readFileSync(new URL(`../extension/${name}`, import.meta.url), "utf8");
const tick = () => new Promise(done => setImmediate(done));

test("addresses of channels, and of pages that aren't", () => {
  const all = {
    "https://www.twitch.tv/LofiGirl": "twitch lofigirl",
    "https://www.twitch.tv/lofigirl/videos?filter=archives": "twitch lofigirl",
    "https://www.twitch.tv/popout/lofigirl/chat?popout=": "twitch lofigirl",
    "https://www.twitch.tv/moderator/lofigirl": "twitch lofigirl",
    "https://www.twitch.tv/": null,
    "https://www.twitch.tv/directory/category/music": null,
    "https://www.twitch.tv/videos/123456": null,
    "https://www.twitch.tv/no%20name": null,
    "https://kick.com/Some-One_1": "kick some-one_1",
    "https://kick.com/popout/some-one/chat": "kick some-one",
    "https://kick.com/browse/clips": null,
    "https://kick.com/category/music": null,
    "https://www.youtube.com/@LofiGirl/streams": "youtube @LofiGirl",
    "https://www.youtube.com/channel/UCSJ4gkVC6NrvII8umztf0Ow": "youtube UCSJ4gkVC6NrvII8umztf0Ow",
    "https://www.youtube.com/c/LofiGirl": "youtube c/LofiGirl",
    "https://www.youtube.com/watch?v=4t4AQ15yj1M&t=3": "youtube watch?v=4t4AQ15yj1M",
    "https://www.youtube.com/live/4t4AQ15yj1M?si=x": "youtube watch?v=4t4AQ15yj1M",
    "https://www.youtube.com/watch?v=<b>": null,
    "https://www.youtube.com/feed/subscriptions": null,
    "https://www.tiktok.com/@someone/live": null,
    "https://www.twitch.tv.example.com/lofigirl": null,
    "http://kick.com/someone": null,
    "chrome://settings": null,
    "": null,
  };
  for (const [address, want] of Object.entries(all)) {
    const got = channelAt(address);
    assert.equal(got && `${got.platform} ${got.name}`, want, address);
  }
  assert.equal(channelAt(undefined), null);
});

// What YouTube wrote on the pages of a live stream, a video, and in the same way of one that is over.
const about = (video, publication) => JSON.stringify({ "@context": "https://schema.org", "@type": "VideoObject", embedUrl: `https://www.youtube.com/embed/${video}`, publication });
const LIVE = about("4t4AQ15yj1M", [{ "@type": "BroadcastEvent", isLiveBroadcast: true, startDate: "2026-11-03T18:00:39+00:00" }]);
const VIDEO = about("dQw4w9WgXcQ");
const OVER = about("overoverove", [{ "@type": "BroadcastEvent", isLiveBroadcast: true, startDate: "2026-11-03T18:00:39+00:00", endDate: "2026-11-03T20:00:39+00:00" }]);

function onPage(address, texts) {
  const page = { url: new URL(address), texts, sent: [], timers: [] };
  let answer, moved;
  vm.runInNewContext(read("youtube.js"), {
    URL,
    get location() { return page.url; },
    document: { querySelectorAll: () => page.texts.map(textContent => ({ textContent })), addEventListener: (_, f) => { moved = f; } },
    chrome: { runtime: { sendMessage: async m => { page.sent.push(m); }, onMessage: { addListener: f => { answer = f; } } } },
    setTimeout: (f, _, ...rest) => page.timers.push(() => f(...rest)),
    clearTimeout: () => { page.timers = []; },
  });
  page.ask = video => { let said; answer(video, {}, x => { said = x; }); return said; };
  page.go = (to, now) => { page.url = new URL(to); page.texts = now; moved(); };
  page.wait = () => { const all = page.timers; page.timers = []; for (const f of all) f(); };
  return page;
}

test("a YouTube page says when its video is live, also after it changes without loading", () => {
  const page = onPage("https://www.youtube.com/watch?v=4t4AQ15yj1M", ["{not json"]);
  assert.deepEqual([page.sent.length, page.ask("4t4AQ15yj1M")], [0, false]);
  page.texts.push(LIVE);
  page.wait();
  assert.deepEqual([page.sent.length, page.ask("4t4AQ15yj1M"), page.ask("dQw4w9WgXcQ")], [1, true, false]);
  // The address changes first, and the page describes the old video for a moment.
  page.go("https://www.youtube.com/watch?v=dQw4w9WgXcQ", [LIVE]);
  page.texts = [VIDEO];
  page.wait();
  assert.deepEqual([page.sent.length, page.ask("dQw4w9WgXcQ"), page.timers.length], [1, false, 0]);
  page.go("https://www.youtube.com/live/overoverove", [OVER]);
  assert.equal(page.ask("overoverove"), false);
  page.go("https://www.youtube.com/@LofiGirl", []);
  assert.equal(page.timers.length, 0);
});

test("a page that never says is asked for some seconds only", () => {
  const page = onPage("https://www.youtube.com/watch?v=dQw4w9WgXcQ", []);
  let n = 0;
  while (page.timers.length) { page.wait(); n++; }
  assert.equal(n, 20);
});

/** The background script in a pretend browser. */
async function browser() {
  const b = { front: undefined, live: false, sent: [], ports: 0, there: true };
  const on = {};
  const event = name => ({ addListener: f => { on[name] = f; } });
  const chrome = {
    runtime: {
      lastError: undefined,
      onMessage: event("message"),
      connectNative: name => {
        assert.equal(name, "im.coven.browser");
        b.ports++;
        const port = { postMessage: m => { b.sent.push(`${m.platform} ${m.name}`); assert.deepEqual(Object.keys(m), ["platform", "name"]); }, onDisconnect: { addListener: f => { b.end = f; if (!b.there) queueMicrotask(f); } } };
        return port;
      },
    },
    tabs: { query: async q => { assert.deepEqual({ ...q }, { active: true, lastFocusedWindow: true }); return b.front === undefined ? [] : [{ id: 1, url: b.front }]; }, sendMessage: async () => { if (b.live === null) throw new Error("no script there"); return b.live; }, onActivated: event("activated"), onUpdated: event("updated") },
    windows: { WINDOW_ID_NONE: -1, onFocusChanged: event("focused") },
  };
  const world = vm.createContext({ chrome });
  const script = new vm.SourceTextModule(read("background.js"), { context: world });
  await script.link(() => new vm.SyntheticModule(["channelAt"], function () { this.setExport("channelAt", channelAt); }, { context: world }));
  await script.evaluate();
  b.tell = async (what, ...args) => { on[what](...args); await tick(); };
  b.show = async url => { b.front = url; await b.tell("activated"); };
  await tick();
  return b;
}

test("Coven is told of channels only, once each", async () => {
  const b = await browser();
  await b.show("https://www.twitch.tv/lofigirl");
  await b.show(undefined);
  await b.show("https://www.twitch.tv/lofigirl/videos");
  await b.show("https://www.twitch.tv/directory");
  assert.deepEqual(b.sent, ["twitch lofigirl"]);
  b.front = "https://kick.com/someone";
  await b.tell("updated", 1, { url: b.front }, { active: false });
  await b.tell("updated", 1, { title: "x" }, { active: true });
  assert.equal(b.sent.length, 1);
  await b.tell("updated", 1, { url: b.front }, { active: true });
  assert.deepEqual(b.sent, ["twitch lofigirl", "kick someone"]);
  // Coming back from another browser.
  await b.tell("focused", -1);
  await b.tell("focused", 3);
  assert.equal(b.sent.length, 3);
  assert.equal(b.ports, 1);
});

test("a YouTube video counts while it is live", async () => {
  const b = await browser();
  await b.show("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  b.live = null;
  await b.show("https://www.youtube.com/watch?v=4t4AQ15yj1M");
  assert.deepEqual(b.sent, []);
  b.live = true;
  await b.tell("message", "live");
  assert.deepEqual(b.sent, ["youtube watch?v=4t4AQ15yj1M"]);
});

test("it connects again after Coven's program ended or wasn't there", async () => {
  const b = await browser();
  await b.show("https://kick.com/someone");
  b.end();
  await b.tell("activated");
  assert.deepEqual([b.ports, b.sent.length], [2, 2]);
  b.there = false;
  b.end();
  await b.tell("activated");
  await b.tell("activated");
  assert.equal(b.ports, 4);
});

test("the manifest asks for three sites and nothing else, and its key gives the id that Coven lets in", () => {
  const m = JSON.parse(read("manifest.json"));
  assert.deepEqual(m.permissions, ["nativeMessaging"]);
  assert.deepEqual(m.host_permissions, ["https://www.twitch.tv/*", "https://kick.com/*", "https://www.youtube.com/*"]);
  const id = crypto.createHash("sha256").update(Buffer.from(m.key, "base64")).digest("hex").slice(0, 32).replace(/./g, c => "abcdefghijklmnop"[parseInt(c, 16)]);
  const app = fs.readFileSync(new URL("../client/browsers.blood", import.meta.url), "utf8");
  assert.ok(app.includes(`"${id}"`) && app.includes(`"${m.browser_specific_settings.gecko.id}"`));
});
