// chatterino.mjs HOME [CHANNELS]: puts the files of a made-up Chatterino in a made-up home folder, in
// the shapes that Chatterino's source writes. With CHANNELS it has that many, two in a tab. The logins
// in settings.json are made up too; `try.sh DIR tokens` looks for where they ended up.
import fs from 'fs';
import path from 'path';
const [home, many] = process.argv.slice(2);
const dir = path.join(home, process.platform === 'darwin' ? 'Library/Application Support' : '.local/share', 'chatterino/Settings');
const split = (name, more = {}) => ({ type: 'split', moderationMode: false, data: { type: 'twitch', name }, filters: [], flexh: 1, flexv: 1, ...more });
const box = (type, ...items) => ({ type, flexh: 1, flexv: 1, items });
const tab = (root, title, lights = true) => ({ ...(title ? { title } : {}), highlightsEnabled: lights, splits2: root });
const window = (type, ...tabs) => ({ type, x: 0, y: 0, width: 800, height: 600, emotePopup: { x: 0, y: 0 }, tabs });
const tabs = many
  ? Array.from({ length: Math.ceil(many / 2) }, (_, i) => tab(box('horizontal', split(`many_${2 * i}`), split(`many_${2 * i + 1}`))))
  : [
      tab(box('horizontal', split('modded', { flexh: 2 }), box('vertical', split('other'), split('coventester'))), 'Friends'),
      tab(box('horizontal', split('', { data: { type: 'mentions' }, filters: ['{0b8a3c6e-7c1f-4c39-9a53-3f1f8cf2b9aa}'] }), split('', { data: { type: 'whispers' } }), split('', { data: { type: 'watching' } })), 'For me'),
      tab(box('vertical', split('red'), box('horizontal', split('green'), split('blue'))), 'Colours', false),
      tab(box('vertical', split('', { data: { type: 'live' } }), split('', { data: { type: 'automod' } }))),
      tab(split('yellow', { filters: ['{0b8a3c6e-7c1f-4c39-9a53-3f1f8cf2b9aa}'] })),
      tab(box('horizontal', split('kicker', { data: { type: 'kick', name: 'kicker', roomID: 1, userID: 2, channelID: 3 } }))),
    ];
const token = what => `made-up-token-${what}`;
const mark = (pattern, more = {}) => ({ pattern, showInMentions: true, alert: true, sound: false, regex: false, case: false, soundUrl: '', color: '#4b282828', ...more });
const ignore = (pattern, more = {}) => ({ pattern, regex: false, isBlock: true, replaceWith: '***', caseSensitive: false, ...more });
fs.mkdirSync(dir, { recursive: true });
const write = (name, what) => fs.writeFileSync(path.join(dir, name), JSON.stringify(what, null, 4));
write('window-layout.json', { windows: [window('main', ...tabs), ...(many ? [] : [window('popup', tab(split('purple')))])] });
write('settings.json', {
  accounts: { uid1: { username: 'someone', userID: '1', clientID: token('client'), oauthToken: token('twitch') }, current: 'someone' },
  kickAccounts: { uid2: { username: 'someone', authToken: token('kick'), refreshToken: token('refresh') } },
  external: { imageUploader: { headers: `Authorization: ${token('uploader')}` } },
  appearance: { tabDirection: 1 },
  highlighting: {
    highlights: [mark('coven'), mark('good game', { sound: true }), mark('quiet', { alert: false }), mark('^gg+$', { regex: true }), mark('GG', { case: true }), mark('@someone')],
    users: [mark('friend')], badges: [{ name: 'broadcaster', displayName: 'Broadcaster' }], blacklist: [{ pattern: 'nightbot', regex: false }],
  },
  filtering: { excludeUserMessages: false, filters: [{ name: 'Mods', filter: 'author.badges contains "moderator"', id: '0b8a3c6e-7c1f-4c39-9a53-3f1f8cf2b9aa' }, { name: 'Broken', filter: 'message.content &&', id: '1b8a3c6e-7c1f-4c39-9a53-3f1f8cf2b9aa' }] },
  ignore: { phrases: [ignore('!drop!'), ignore('spoiler'), ignore('(ad)', { isBlock: false }), ignore('(\\w+)ing\\b', { regex: true, isBlock: false, replaceWith: '\\1in', caseSensitive: true }), ignore('(oops', { regex: true })], enableTwitchBlockedUsers: true, showBlockedUsers: 1 },
  nicknames: [{ name: 'bertil', replace: 'Bertie', isRegex: false, isCaseSensitive: false }, { name: '^(.+)_tv$', replace: '\\1', isRegex: true, isCaseSensitive: false }],
});
write('commands.json', { commands: [['/hug', '/me hugs {1}'], ['/hi', 'hello from {channel.name}'], ['/re', '@{user.name} {1+}'], ['/dm', '/w {1} hi'], ['/game', 'playing {stream.game}']].map(([name, func]) => ({ name, func, showInMsgContextMenu: false })) });
