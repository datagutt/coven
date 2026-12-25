// Tells Coven which channel is in front: the tab that shows in the window that was used last.
// It learns the addresses of tabs on the three sites in the manifest only, and keeps none.
import { channelAt } from "./channel.js";

let port = null;
let said = "";
let looks = 0;

// Coven's program, which the browser starts and which ends with the browser. While Coven isn't
// connected to this browser it can't be started, and the next change of tab tries again.
function connect() {
  if (port) return;
  const mine = port = chrome.runtime.connectNative("im.coven.browser");
  mine.onDisconnect.addListener(() => {
    void chrome.runtime.lastError;
    if (port === mine) { port = null; said = ""; }
  });
}

async function look() {
  connect();
  const turn = ++looks;
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  const channel = channelAt(tab?.url);
  if (!channel) return;
  if (channel.video && !(await chrome.tabs.sendMessage(tab.id, channel.video).catch(() => false))) return;
  const message = { platform: channel.platform, name: channel.name };
  const text = JSON.stringify(message);
  if (!port || text === said || turn !== looks) return;
  said = text;
  port.postMessage(message);
}

const again = () => { look().catch(() => {}); };
chrome.tabs.onActivated.addListener(again);
chrome.tabs.onUpdated.addListener((_, change, tab) => { if (tab.active && (change.url || change.status === "complete")) again(); });
// Another browser may have told Coven something since, so this one says it again.
chrome.windows.onFocusChanged.addListener(id => { said = ""; if (id !== chrome.windows.WINDOW_ID_NONE) again(); });
chrome.runtime.onMessage.addListener(again);
again();
