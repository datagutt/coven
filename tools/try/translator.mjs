// A pretend LibreTranslate. Plain HTTP on TRANSLATOR_PORT, with English, Spanish, German and Norwegian.
// What it "translates" is the text in capitals with the language in front, so that one sees what it was sent.
// Its log has how long each text is, and never the text, which /texts gives.
//
//   /do?down=1       hangs up on everything; down=0 ends that. The same for these:
//   /do?slow=2000    takes so many milliseconds
//   /do?refuse=429   answers with this status
//   /do?empty=1      has no languages yet
//   /texts           everything it was sent, a line each
import http from 'node:http';
const now = { down: 0, slow: 100, refuse: 0, empty: 0 }, texts = [];
const names = { en: 'English', es: 'Spanish', de: 'German', nb: 'Norwegian' };
const few = { es: ['que', 'hola', 'muy', 'es', 'el', 'esto', 'los', 'amigos'], de: ['das', 'ist', 'nicht', 'und', 'der'], nb: ['det', 'er', 'ikke', 'jeg', 'og'], en: ['the', 'is', 'this', 'are', 'you', 'so', 'good', 'that'] };
http.createServer((q, r) => {
  const url = new URL(q.url, 'http://x');
  if (url.pathname === '/do') { for (const [k, v] of url.searchParams) now[k] = Number(v); return r.end(JSON.stringify(now) + '\n'); }
  if (url.pathname === '/texts') return r.end(texts.join('\n') + '\n');
  if (now.down) return q.socket.destroy();
  let body = '';
  q.on('data', d => body += d).on('end', () => setTimeout(() => {
    const say = (status, v) => { console.log(q.method, url.pathname, status, body.length); r.writeHead(status, { 'Content-Type': 'application/json', Connection: 'close' }); r.end(JSON.stringify(v)); };
    if (now.refuse) return say(now.refuse, { error: 'no' });
    if (url.pathname === '/languages') return say(200, now.empty ? [] : Object.keys(names).map(code => ({ code, name: names[code], targets: Object.keys(names) })));
    const a = JSON.parse(body);
    if (process.env.TRANSLATOR_KEY && a.api_key !== process.env.TRANSLATOR_KEY) return say(403, { error: 'Invalid API key' });
    if (url.pathname === '/detect') {
      const words = a.q.toLowerCase().split(' '), found = Object.keys(few).map(language => ({ language, n: words.filter(w => few[language].includes(w)).length })).sort((a, b) => b.n - a.n)[0];
      return say(200, [found.n ? { confidence: 95, language: found.language } : { confidence: 0, language: 'en' }]);
    }
    if (url.pathname === '/translate') { texts.push(...a.q); return say(200, { translatedText: a.q.map(t => `[${a.target}] ${t.toUpperCase()}`) }); }
    say(404, { error: 'no' });
  }, url.pathname === '/translate' ? now.slow : 2));
}).listen(Number(process.env.TRANSLATOR_PORT), '127.0.0.1');
