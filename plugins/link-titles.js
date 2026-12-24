// Shows the title of a page somebody links to. It only knows the sites in `hosts`: to have it know
// another, write its host there and add the plugin again.
export const spec = {
  name: "Link titles",
  about: "Shows the titles of linked pages",
  rights: ["messages", "notes"],
  hosts: ["www.youtube.com", "en.wikipedia.org", "github.com"],
};

export async function run(ctx) {
  const link = ctx.message.text.match(/https:\/\/\S+/)?.[0];
  if (!link) return;

  const video = link.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|live\/))([\w-]{11})/)?.[1];
  if (video) {
    // YouTube tells apps about its videos in a small file of their own.
    const page = await get(ctx, `https://www.youtube.com/oembed?format=json&url=https://youtu.be/${video}`);
    if (page) ctx.note(JSON.parse(page.text).title);
    return;
  }

  if (!spec.hosts.includes(link.split("/")[2])) return;
  const page = await get(ctx, link);
  const title = page?.text.match(/<title[^>]*>([^<]+)/i)?.[1];
  if (title) ctx.note(plain(title));
}

// A page that is gone or a site that is down is nothing to complain about.
async function get(ctx, link) {
  try {
    const page = await ctx.fetch(link);
    return page.status === 200 ? page : null;
  } catch {
    return null;
  }
}

function plain(html) {
  const names = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return html.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) =>
    name ? names[name] ?? all : String.fromCodePoint(dec ? Number(dec) : parseInt(hex, 16)));
}
