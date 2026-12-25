// A pretend browser that starts Coven's program as Chrome would for our extension, and speaks its
// "native messaging": browser.mjs PROGRAM FILE. It sends what FILE says, such as `twitch modded`,
// whenever that changes, and goes when it is empty.
import { spawn } from "node:child_process";
import fs from "node:fs";
import { framed, ID } from "./framed.mjs";

const [program, file] = process.argv.slice(2);
const host = spawn(program, [`chrome-extension://${ID}/`], { stdio: ["pipe", "inherit", "inherit"] });
host.on("exit", code => { console.log(`the program ended with ${code}`); process.exit(0); });
let said = "";
setInterval(() => {
  const now = fs.readFileSync(file, "utf8").trim();
  if (now === said) return;
  said = now;
  if (!now) { host.stdin.end(); return; }
  const at = now.indexOf(" ");
  host.stdin.write(framed(JSON.stringify({ platform: now.slice(0, at), name: now.slice(at + 1) })));
  console.log(`sent ${now}`);
}, 100);
