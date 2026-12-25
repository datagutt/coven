// Says whether the video on this page is live. An address doesn't tell, and only live ones have a chat.
// YouTube describes the video on the page itself, a moment after the address changes.

const videoHere = () => new URL(location.href).searchParams.get("v") ?? location.pathname.match(/^\/live\/([^/]+)/)?.[1] ?? "";

/** Whether `video` is live, or null while the page doesn't say. */
function isLive(video) {
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    let about;
    try { about = JSON.parse(s.textContent); } catch { continue; }
    if (!about?.embedUrl?.endsWith(`/${video}`)) continue;
    return [about.publication ?? []].flat().some(p => p.isLiveBroadcast === true && !p.endDate);
  }
  return null;
}

let waits;
function look(tries = 20) {
  clearTimeout(waits);
  const video = videoHere();
  if (!video) return;
  const live = isLive(video);
  if (live) chrome.runtime.sendMessage("live").catch(() => {});
  else if (live === null && tries > 0) waits = setTimeout(look, 500, tries - 1);
}

chrome.runtime.onMessage.addListener((video, _, answer) => { answer(isLive(video) === true); });
document.addEventListener("yt-navigate-finish", () => look());
look();
