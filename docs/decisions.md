# Decisions

Settled on 23 and 24 December 2026.

| Decision | Why |
|---|---|
| One server, several invited users | Friends can share it. It stays small and private until Blood matures. |
| Our own WebSocket protocol, not IRC | IRC can't carry polls, mod queues or emotes well. |
| Caddy handles incoming TLS | Blood's TLS is unaudited, and its docs say to put a proxy in front. |
| OpenSSL (Linux) and Apple's networking (macOS) for outgoing TLS | User tokens shouldn't depend on unaudited code. Crypt does the same for mail. |
| Blood's own SQLite package | It has full-text search, and normal SQLite tools can read the files. |
| Private APIs wherever the official ones fall short | Needed for unban requests, mod comments, betting and more. Kept in a separate module so a break can't stop chat. |
| Optional second Twitch login, as Twitch's Android TV app | The private API is unlikely to accept our own app's login. It is unofficial and may put an account at risk, and users are told so. |
| The host registers the platform apps | No third-party login service sees anyone's tokens. |
| No passwords: people sign in with their Twitch or Kick account, and the same account opens the same Coven everywhere | Decided by the owner, after two devices had ended up as two users. Links and codes for devices stay as another way in, also for who has no such account. |
| A new server knows its host by their name on Twitch or Kick, in `coven.toml` | Decided by the owner. Until then a link in the log was the only way. |
| People join by invite, or ask and are let in. How much of the history they may read is up to the host | Decided by the owner. |
| A server can be open to anyone, with a front page, rules and limits, and its host decides how long chat is kept and who may search it | Agreed with the owner. Twitch forbids public collections of its chat, so an open server doesn't let everybody search unless the host turns it on. |
| What a server says about the chat it keeps is written by its host. Coven only shows the host what is true with their settings | Decided by the owner. |
| Who writes in a chat can have a server keep nothing of theirs, at `/leave-me-out` | Agreed with the owner. Twitch wants people to be able to opt out. Their messages stay for an hour, because moderators need them. |
| The host runs the server from its own pages at `/admin`, and not from the app | The owner found it odd to have an administrator's tasks in a chat app. The app has a button that opens them, and tells the host when somebody asks to come in. |
| YouTube: private API to read, official API to send and moderate | The default quota allows about 500 messages or 50 bans a day for the whole server. Users can add their own Google app. |
| YouTube sends its chat as it is written, the way its website gets it, and is asked every few seconds only when that fails | Asked, it gives up to 15 seconds of chat at once, which then stood in blocks between the other platforms' in merged splits. [What was tried](tests.md#youtube-live-chat-as-it-is-written-passed). |
| MIT licence, Blood pinned to 0.0.26 | Moltorino is MIT. Blood changes without backward compatibility. We take ideas from Crypt but no code, because it has no licence. |
| Our own small package for animated WebP, nothing vendored | Blood decodes single WebP frames. Splitting an animation into frames and stacking them is a small job, and it keeps smooth edges that GIF would lose. Reported as [blood#2878](https://github.com/anomalyco/blood/issues/2878). |
| Stay within the window's 256 images instead of copying Blood's `pkg/ui` | Only pictures on screen are uploaded, one image each, and the one off screen longest makes room. The package is 12 MB and changes daily. If a screen ever shows more than 250 different pictures, the rest stay blank until [blood#2078](https://github.com/anomalyco/blood/issues/2078) is fixed. |
| Users can theme colours, fonts, spacing, message layout and the look of single channels, and share their themes | Asked for by the owner. |
| Translation: Apple's own in the Mac app, LibreTranslate beside the server for Linux and web | Asked for by the owner. Chat text goes to no outside service. Apple's needs macOS 26. |
| The mascot and icon is a black cat in a witch's hat | Picked by the owner. "Chat" is French for cat. The drawing is `client/icon.svg`. |
| Plugins are JavaScript files that run in a sandbox on the server, with [PsychoScript](https://github.com/anomalyco/psychoscript) | They work on every device, get only the rights the user gives them and never see a login. PsychoScript has a version in Blood under the MIT licence; its 199 core tests pass with Blood 0.0.21. |
| Each platform's chat is read in a process of its own | A mistake in Blood code, such as cutting a text in the middle of a character, ends the whole process and can't be caught. Anybody can write in a chat, so what one message sets off mustn't take every other chat with it. [What was tried](tests.md#readers-in-processes-of-their-own-passed). |
| The app keeps drawing while its window is covered, at most 15 times a second | Streamers capture it with OBS. It stops only while minimised or hidden. |
| The server's target, for one person or a small group with about 20 channels: 1 shared CPU, 256 MB and 10 GB of disk, using under 64 MB and 5% of a core in normal use | The smallest cheap VPS should do. Agreed with the owner. |
| TikTok waits for now | Decided by the owner, and again after a [second try](tests.md#tiktok-live-chat-reading-not-possible-for-a-plain-client-so-not-built) as Chrome. TikTok tells neither us nor Moltorino the number of a room, and the other ways need a company that sees which channels are read. |
| `/spam` and `/pyramid` are built | Asked for by the owner. Whether they are fine in a chat is up to its moderators and the user. |
| On a weak signal: first send less, then send the same over Wi-Fi and mobile data at once, and UDP only if that isn't enough. The [plan](weak-signal.md) | Asked for by the owner, for streamers who are out and about, and the order agreed with them. |
| Coven's own words in more languages, Norwegian and English first. The [plan](languages.md) | Asked for by the owner. |
| The × on a split asks first only when a channel would be removed with it | Decided by the owner. |
| Buttons have icons, but *Filter* and *Translate* are words where there is room | Decided by the owner. |
| The Android app is a part of Coven. The [plan](android.md) | Decided by the owner after trying the prototype. |
| A phone gets its notifications over a connection of its own to the user's server, not through Google | Asked for by the owner. Google would see when somebody gets a message, and every host would need an account there. It costs a lasting notification, so it is off until the user turns it on. [How it works](android.md#how-notifications-work). |
| The phone asks the server whether it is still there, and never the other way round | Each question from the server would wake the phone. For the same reason `compose.yaml` tells Caddy not to ask, which takes Caddy 2.11. |
| The domain is coven.im | Picked and bought by the owner. The Mac app's id is `im.coven.desktop` to match. |
| The host's settings are in a file, `coven.toml` | Asked for by the owner: a file is nicer than environment variables, which still work and win. |
| The name, the cat, the icon and the emotes are not under MIT, but under [a licence of their own](../brand/LICENSE) | Asked for by the owner: a published fork must rebrand. |
| The website looks like a blacklight concert poster: the cat fills the page and eats the chat | Picked by the owner from three mockups. |
| The website and the server's pages are written in Blood with [blood-web](https://github.com/anomalyco/blood-web) | Asked for by the owner. blood-web calls itself experimental, so every package file names the same commit of it. |
| The website's files are built on Vercel, under LEKANGER SOLUTIONS | The owner asked for that team. The build fetches Blood and a WebAssembly linker, because Vercel's own linker is too old for Blood. |
| The website shows the Twitch, Kick and YouTube logos | Asked for by the owner. |
