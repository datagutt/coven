// Tests the app as the program that a browser starts: APP=PATH node --test tools/host_test.mjs
// It speaks to it as a browser does, in a folder of its own.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { framed, ID } from "./try/framed.mjs";

const app = path.resolve(process.argv[2] ?? process.env.APP);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "coven-host-"));
test.after(() => fs.rmSync(dir, { recursive: true }));
const file = path.join(dir, "browser.json");
const start = (args = [`chrome-extension://${ID}/`]) => {
  const p = spawn(app, args, { env: { COVEN_HOME: dir }, stdio: ["pipe", "pipe", "pipe"] });
  p.out = "";
  for (const s of [p.stdout, p.stderr]) s.on("data", d => { p.out += d; });
  p.done = new Promise(r => p.on("exit", (code, signal) => r(code ?? signal)));
  p.say = (platform, name) => p.stdin.write(framed(JSON.stringify({ platform, name })));
  return p;
};
const read = () => { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; } };
const until = async f => { for (let i = 0; i < 100; i++) { if (f()) return true; await new Promise(r => setTimeout(r, 20)); } return false; };

test("it keeps the last channel it was told, checked, where only this user can read it", async () => {
  const p = start();
  p.say("twitch", "Modded");
  assert.ok(await until(() => read()?.name === "modded"));
  assert.equal(fs.statSync(file).mode & 0o777, 0o600);
  for (const [platform, name] of [["tiktok", "x"], ["twitch", "../../x"], ["twitch", ""], ["kick", 5]]) p.say(platform, name);
  p.stdin.write(framed("not json"));
  // A message in two pieces, and two in one.
  const both = Buffer.concat([framed('{"platform":"kick","name":"one"}'), framed('{"platform":"youtube","name":"@LofiGirl"}')]);
  p.stdin.write(both.subarray(0, 10));
  await new Promise(r => setTimeout(r, 50));
  p.stdin.write(both.subarray(10));
  assert.ok(await until(() => read()?.platform === "youtube"));
  assert.deepEqual(read(), { platform: "youtube", name: "@LofiGirl" });
  p.stdin.end();
  assert.equal(await p.done, 0);
  assert.equal(p.out, "");
});

test("it ends when it is told far too much", async () => {
  const p = start();
  p.stdin.write(Buffer.from([255, 255, 255, 127]));
  assert.equal(await p.done, 1);
});

test("Firefox starts it in its own way, and a second browser may be there", async () => {
  const one = start(), two = start(["/x/im.coven.browser.json", "extension@coven.im"]);
  one.say("twitch", "one");
  assert.ok(await until(() => read()?.name === "one"));
  two.say("twitch", "two");
  assert.ok(await until(() => read()?.name === "two"));
  one.stdin.end(); two.stdin.end();
  assert.deepEqual([await one.done, await two.done], [0, 0]);
});
