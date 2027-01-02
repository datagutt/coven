// A pretend YouTube on TUBE_PORT, as far as the server asks it anything: `@streaming` streams,
// `@resting` doesn't, and nobody else exists. Logs every request it gets. The official API and
// Google's login are here too, see google.mjs.
//
// POST /pretend with {"trouble": 429} makes every answer that status, "html" a page instead of JSON,
// and "" ends the trouble; {"live": false} ends the stream; {"skip": true} forgets where readers were;
// {"quota": 50} is all a Google app may spend; {"video": "streaming22"} starts another stream.
// {"stream": false} refuses to send messages as they are written, so that the server has to ask for them, and
// {"cut": true} breaks off the answers that are being sent.
import http from 'http'; import { google, webId, setQuota } from './google.mjs';
const id = 'UCstreamingstreamingaaaa'; let video = 'streaming11';
let trouble = '', live = true, streams = true, base = 0, n = 0; const open = new Set(); export const said = [], tube = { handle: 'streaming' };
const names = ['ada', 'bertil', 'cleo', 'dorthe'], words = 'this stream is moving along quite nicely today and nobody asked for the song name yet'.split(' ');
const by = i => ({ authorName: { simpleText: '@' + names[i % 4] }, authorExternalChannelId: 'UC' + names[i % 4].padEnd(22, 'x'), timestampUsec: String(Date.now() * 1000), id: webId(i),
  authorBadges: i % 4 ? [] : [{ liveChatAuthorBadgeRenderer: { icon: { iconType: 'MODERATOR' }, tooltip: 'Moderator' } }] });
const rate = +(process.env.RATE ?? 1000); if (rate) setInterval(() => { const i = n++, text = { runs: [{ text: words.slice(i % 5, i % 5 + 2 + i % 9).join(' ') + ' ' + i }] };
  said.push({ addChatItemAction: { item: i % 11 === 10 ? { liveChatPaidMessageRenderer: { ...by(i), message: text, purchaseAmountText: { simpleText: '$5.00' } } } : { liveChatTextMessageRenderer: { ...by(i), message: text } } } });
  if (i % 13 === 12) said.push({ removeChatItemAction: { targetItemId: webId(i - 2) } }); }, rate);
const drop = i => said.push({ markChatItemAsDeletedAction: { targetItemId: webId(i) } });
const world = { get live() { return live }, owner: id, get video() { return video }, drop,
  find: ok => Array.from({ length: n }, (_, i) => i).find(ok),
  clear: who => said.push({ markChatItemsByAuthorAsDeletedAction: { externalChannelId: who } }),
  say: (who, text) => { const i = n++; said.push({ addChatItemAction: { item: { liveChatTextMessageRenderer: { ...by(1), id: webId(i), authorName: { simpleText: who.at }, authorExternalChannelId: who.id, message: { runs: [{ text }] },
    authorBadges: who.mod ? [{ liveChatAuthorBadgeRenderer: { icon: { iconType: 'MODERATOR' }, tooltip: 'Moderator' } }] : [] } } } }) } };
http.createServer((q, s) => { let b = ''; q.on('data', d => b += d); q.on('end', () => {
  if (google(q, b, s, world)) return;
  const p = q.url.split('?')[0].replace('/youtubei/v1/', ''), a = JSON.parse(b || '{}');
  const out = (c, o) => { console.log(new Date().toISOString().slice(11, 23), c, p, JSON.stringify({ ...a, context: undefined })); s.writeHead(c, { 'Content-Type': 'application/json' }); s.end(typeof o === 'string' ? o : JSON.stringify(o)); };
  if (p === '/pretend') { if ('trouble' in a) trouble = a.trouble; if ('live' in a) live = a.live; if (a.skip) base = said.length; if (a.quota) setQuota(a.quota); if (a.video) video = a.video; if ('stream' in a) streams = a.stream; if (a.cut) for (const o of open) o.destroy(); return out(200, {}); }
  if (trouble === 'html') return out(200, '<!DOCTYPE html><title>Before you continue to YouTube</title>');
  if (trouble) return out(trouble, {});
  if (p === 'navigation/resolve_url') { const m = /@(streaming|resting)(\/live)?$/.exec(a.url.replace('@' + tube.handle, '@streaming')); if (!m) return out(404, { error: { code: 404 } });
    return out(200, { endpoint: m[1] === 'streaming' && m[2] && live ? { watchEndpoint: { videoId: video } } : { browseEndpoint: { browseId: m[1] === 'streaming' ? id : 'UCrestingrestingrestingaa' } } }); }
  if (p === 'player') return out(200, { videoDetails: { title: 'Hello from YouTube' }, microformat: { playerMicroformatRenderer: { category: 'Gaming', liveBroadcastDetails: { isLiveNow: live, startTimestamp: '2026-12-24T01:00:00+00:00' } } } });
  if (p === 'updated_metadata') return out(200, { actions: [{ updateViewershipAction: { viewCount: { videoViewCountRenderer: { originalViewCount: '321' } } } }] });
  if (p === 'browse') return out(200, { metadata: { channelMetadataRenderer: { vanityChannelUrl: 'http://www.youtube.com/@' + (a.browseId === id ? tube.handle : 'resting') } } });
  const owner = { videoSecondaryInfoRenderer: { owner: { videoOwnerRenderer: { navigationEndpoint: { browseEndpoint: { browseId: id } } } } } };
  if (p === 'next' && a.videoId !== video) return out(200, {});
  if (p === 'next') return out(200, { contents: { twoColumnWatchNextResults: { results: { results: { contents: [owner] } }, conversationBar: { liveChatRenderer: { continuations: [{ reloadContinuationData: { continuation: 'top' } }], ...(live ? {} : { isReplay: true }) } } } } });
  const some = (from, c = 'timedContinuationData') => ({ continuationContents: { liveChatContinuation: { continuations: [{ [c]: { timeoutMs: +process.env.PACE || 3000, continuation: String(said.length) } }], actions: said.slice(from) } } });
  const lost = a.continuation !== 'all' && +a.continuation < base, start = a.continuation === 'all' ? Math.max(0, said.length - 70) : +a.continuation;
  if (p === 'live_chat/get_streaming_live_chat' && streams) {
    if (!live || lost || a.continuation === 'top') return out(200, [{}]);
    console.log(new Date().toISOString().slice(11, 23), 200, p, a.continuation); open.add(s); s.on('close', () => open.delete(s));
    let at = said.length; s.writeHead(200, { 'Content-Type': 'application/json' }); s.write('[' + JSON.stringify(some(start)));
    const more = setInterval(() => { if (said.length > at) { s.write(',\r\n' + JSON.stringify(some(at))); at = said.length; } }, 100);
    setTimeout(() => s.end(']'), 10000); return s.on('close', () => clearInterval(more));
  }
  if (p !== 'live_chat/get_live_chat') return out(404, {});
  if (a.continuation === 'top') return out(200, { continuationContents: { liveChatContinuation: { header: { liveChatHeaderRenderer: { viewSelector: { sortFilterSubMenuRenderer: { subMenuItems: ['top', 'all'].map(c => ({ continuation: { reloadContinuationData: { continuation: c } } })) } } } } } } });
  if (!live) return out(200, {});
  if (lost) return out(200, { continuationContents: { liveChatContinuation: { continuations: [{ reloadContinuationData: { continuation: 'all' } }] } } });
  out(200, some(start, 'invalidationContinuationData'));
}); }).listen(+process.env.TUBE_PORT);
console.log('ready');
