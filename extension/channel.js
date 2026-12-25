// Which channel an address is of. Coven checks the names again.

// First words of addresses that are pages of the site's own, not channels.
const OWN = {
  twitch: "activate annual-recap bits broadcast collections communities creatorcamp dashboard directory downloads drops email-verification event following friends inventory jobs login logout messages moderator p partner payments popout prime privacy products redeem redirect search security settings signup store subs subscriptions team teams terms turbo user videos wallet watchparty".split(" "),
  kick: "about api auth blog browse careers categories category clips community-guidelines creator-dashboard dashboard dmca drops following help home login messages mobile oauth popout privacy-policy register search settings signup stream subscriptions support terms-of-service transactions u video videos wallet".split(" "),
};

/** The channel, as `{ platform, name }`, or null. With `video`, its name is a video, which counts only while it is live. */
export function channelAt(address) {
  let url;
  try { url = new URL(address ?? ""); } catch { return null; }
  if (url.protocol !== "https:") return null;
  const path = url.pathname.split("/").filter(Boolean);
  switch (url.hostname) {
    case "www.twitch.tv": return named("twitch", path, /^\w{1,25}$/);
    case "kick.com": return named("kick", path, /^[\w-]{1,40}$/);
    case "www.youtube.com": return onYouTube(url, path);
  }
  return null;
}

function named(platform, path, allowed) {
  // A chat in a window of its own, and Twitch's page for moderators.
  if (path[0] === "popout" || (platform === "twitch" && path[0] === "moderator")) path = path.slice(1);
  const name = (path[0] ?? "").toLowerCase();
  return allowed.test(name) && !OWN[platform].includes(name) ? { platform, name } : null;
}

function onYouTube(url, path) {
  const [first = "", second = ""] = path;
  const video = first === "watch" ? url.searchParams.get("v") : first === "live" ? second : null;
  if (video !== null) return /^[\w-]{11}$/.test(video) ? { platform: "youtube", name: `watch?v=${video}`, video } : null;
  if (first.startsWith("@")) return { platform: "youtube", name: decode(first) };
  if (["channel", "c", "user"].includes(first) && second) return { platform: "youtube", name: first === "channel" ? second : `${first}/${decode(second)}` };
  return null;
}

function decode(s) { try { return decodeURIComponent(s); } catch { return s; } }
