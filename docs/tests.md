# What the first tests showed

Run on 23 December 2026 on an Apple Silicon Mac with a 120 Hz display. The chat window test is in `spikes/` and is meant to be thrown away. The server test became the real server.

## Chat window: passed

`spikes/chat_window` shows 100 new messages a second with 200 different animated 7TV emotes. Run `./fetch_emotes.sh`, build, then `chat_window --bench`.

| | Following chat | Scrolling history |
|---|---|---|
| Frame rate | 119 fps | 120 fps |
| Slowest frame | 9.6 ms | 9.6 ms |
| Our work per frame, typical / 99th percentile | 0.31 / 0.77 ms | 0.37 / 2.47 ms |
| Emotes on screen | about 193 | about 196 |

What it means for the client:

- **A window holds at most 256 images.** Past that, `upload_image` returns an empty image and nothing is drawn. Use one image per emote, replace its pixels when the frame changes, and free images that scroll away. Emotes, badges and avatars share the 256. [blood#2078](https://github.com/anomalyco/blood/issues/2078) asks for more on Windows; macOS and Linux have the same cap.
- **Linux also draws at most 1,024 images a frame.** Not tested there.
- **Animated WebP shows only its first frame** ([blood#2878](https://github.com/anomalyco/blood/issues/2878), ours). Until that changes, the server supplies GIFs.
- **Decoded emotes need a memory limit.** Keeping all 16,003 frames decoded took about 690 MB. Decode only what is on screen.
- **Use `ui.tokens.layout_rich`** for messages. It places inline images, wraps lines and handles right-to-left text, but we draw its result ourselves. The test adds up character widths, which ignores kerning.
- **Right-click never reaches the app** ([blood#168](https://github.com/anomalyco/blood/issues/168)). On macOS we can probably catch it in a small native file. Not tried yet.
- **Text can't be selected across messages** ([blood#477](https://github.com/anomalyco/blood/issues/477)).

## Server: passed

The first version ran in a 153 MB Docker image on Linux arm64. It read 16 Twitch channels for 90 seconds without logging in.

- 786 messages saved and searchable, 6 marked deleted by moderators.
- Dropped its connection halfway and carried on. Chat sent during a gap is not recovered yet.
- Refused a fake Twitch server with a self-signed certificate.
- Used about 10 MB of memory and 1% of a CPU core.
- Standard `sqlite3` opened the database and its integrity check passed.

## Step 1, the app and the server together: passed

Run against live Twitch chat, with the app driven by a script.

- Signed in with an invite link, and signed in a second app with a device code. Removing that device signed it out.
- Killed the server: the app kept its history readable, reconnected, and showed how long the server had missed the chat.
- Scrolled back through 6,506 messages, including Japanese, Arabic and long links, using 93 MB of memory.
- Read position moved from one app to the other.
- Through Caddy, a test script received chat for 40 seconds. The app refused Caddy's untrusted test certificate, as it should.

What it means for later steps:

- **Redraw only when something visible changes.** Redrawing for messages in hidden channels cost about 17% of a core.
- **Emoji draw in grey inside text.** Colour needs them placed as images, so it belongs with emotes in step 2.
- **A line holding right-to-left text needs a left-to-right mark in front**, or the name and time swap sides.

Not covered: the app through Caddy with a public certificate, x86-64, long runs, starting with a very large database, resizing and trackpad scrolling by hand, and a Mac going to sleep.

## Step 2, tabs, splits, emotes and badges: passed

Run on 23 December 2026 against live Twitch chat, with the app driven by a script.

- Emotes from 7TV, BetterTTV, FrankerFaceZ and Twitch, and badges, appeared in messages. The server fetched all 292 different pictures from two runs without a failure: 3 seconds the first time, 0.05 from its folder.
- Emotes kept moving while no messages came in. That redraws the images without building the window's contents again.
- Splits could be opened, resized, scrolled separately and closed. The other channels stayed as they were.
- After the server was killed and started again, the app reconnected and found the pictures at their new address.
- With only the app's connection cut for 45 seconds on 24 December, the server kept receiving. Once back, both splits had every message the server had, 59 and 209. An app that was closed for 30 seconds got the newest 200 and loads older ones when scrolled.
- With two splits on screen the real app used 3.7% of a core and the server 1.1%.

The Docker image, built with Blood 0.0.21 on Linux arm64, on 24 December 2026:

- The build ran the server's and the libraries' 41 tests on Linux.
- With one CPU and 256 MB of memory it read 22 live channels using 0.8% of a core and 29 MB, made an invite while running, stopped in 0.6 seconds and kept its channels.
- It served about 200 pictures at once in 0.2 seconds from its folder, and did so with `BLOOD_THREADS` at anything from 2 to 12.
- Through Caddy with a certificate of its own making, chat and all 87 pictures came through.
- The Mac app, driven by a script, showed three splits from it with no picture missing.

Found on the way:

- **Blood 0.0.20 can't run the server on one CPU.** Pictures never loaded, with no error, because `BLOOD_THREADS` could only lower the number of threads ([blood#1669](https://github.com/anomalyco/blood/issues/1669)). 0.0.21 fixes it.
- Text measured a second time by the UI library can come out a hair wider than our layout made it, and then wraps. Give text boxes a fixed size and set `skip_text_measure`.

Not covered: x86-64; Cmd+W and Shift+Cmd+W on a real keyboard; two real devices sharing tabs (only in the hub's and the model's tests); emotes that go on top of others in the real app (only in tests); more than 250 different pictures on one screen.

## Step 3, logging in, sending and moderating: passed against a made-up Twitch

Run on 24 December 2026 with the app driven by a script, and a small program that answers like Twitch's chat, login and API. Not yet tried with a real Twitch account.

- Logged in with a code, sent, and answered a message. The app's own messages came back through chat like everybody else's.
- Deleted a message with its button, and timed someone out from their user card and with `/timeout`.
- When Twitch refused a message or command, the app said why and put the text back in the box.
- With the server gone, a message stayed in the box and was not sent later. After the server started again the login still worked.
- The Docker image, with one CPU and 256 MB, got a login code from the real Twitch.

How it behaves:

- **A chat you point at stays put for 2 seconds** after the pointer last moved, so a message can't slide away from under a click on Ban. After that the buttons hide until the pointer moves again.
- **The server keeps to Twitch's limits on messages** and says so instead of sending, because going over them gets the account ignored for an hour.

Not covered: a real account, whether Twitch's API treats `/me` as chat does, several accounts in the real app (only in tests), and AutoMod, which isn't built.

## Reading Kick: passed

Run on 24 December 2026 against public Kick channels without an account, and against a small program that answers like Kick, with the app driven by a script.

- Kick's website tells a plain client the numbers of a channel, from the Mac and from the Linux image.
- The server read 14 busy channels while a separate script listened to the same ones. In 293 seconds both got the same 17,899 messages, and all 18 deleted ones were marked.
- The Linux image, with one CPU and 256 MB, and the Mac server got the same 4,855 messages in one minute. The image used 32 MB. The Mac server used 2% of a core and stayed at 44 MB, with about 3,500 messages a minute.
- All 868 different pictures those chats used were fetched, and the app's decoder could read every one.
- A second recording of 270,000 messages on 64 channels had every kind of event we show: replies, deletions, bans, a cleared chat, subs, gifted subs, Kicks and raids. The tests use recorded events with the names changed.
- Against the made-up Kick, the app showed all of those, a dropped connection came back with a notice of the gap, and a refused key was logged and tried again after 10 minutes.
- Under Settings, platforms can be shown as icons instead of names. The app remembered it after a restart, and in a 340 by 400 window the buttons that close a split stayed.

How it behaves:

- **Kick has no official way to read chat without an account.** We use the public Pusher service, whose address Kick changed in October 2026 and may change again. `COVEN_KICK_CHAT` is for then.
- **Some of Kick's badges are 3840 pixels wide**, which the app won't draw. The server asks for them 64 wide.
- **Kick has no pictures of its role badges**, like moderator and VIP, so `tools/badges/kick.py` draws ours.

Found on the way: the test "a login is made, kept over a restart and ended" fails by chance about once in 45 runs, because it looks for `t1` and `r1` in text that also holds a random sign-in token. The Docker build runs it.

Not covered: gifted subs that Kick splits over several events, which never came; clicking "Open on Kick", which would open a browser; x86-64; runs longer than 20 minutes.

## Resource use

Measured on 23 December 2026 on an M3 Pro, release builds, with made-up chat. "Before" is commit 89b75e0. The database held 300,000 messages in 16 channels.

What the server does while nobody gets chat:

| | Before | After |
|---|---|---|
| Checking the database at start and at the first write | 0.6 s | under 0.05 s |
| Erasing old messages, every hour, with none old | 731 ms | 14 ms |
| Listing a user's 16 channels, at every sign-in | 48 ms | 0.4 ms |
| A moderator deletes one message | 51 ms | 0.3 ms |
| A user is banned or timed out | 47 ms | 0.2 ms |
| The whole chat is cleared, 18,750 messages | 1.6 s | 1.2 s |

All but the last grew with the size of the whole database. Now they don't.

Wakeups a second, from macOS's interrupt wakeup counter:

| | Before | After |
|---|---|---|
| App, 16 silent channels | 25 | 8 |
| App, 50 messages a second on screen | 21 | 7 |
| Server, 16 silent channels | 26 | 12 |

Steady load costs the same as before, within what varies from run to run:

- Server, 16 channels with 2 messages a second each: 1 to 3% of a core and 6 to 9 MB of memory. 20 clients instead of none add about a third more instructions.
- App, 50 messages a second on screen: about 4% of a core. Messages already share redraws, 10 a second, because the server sends them in batches.
- App, only hidden channels busy: about 0.5% of a core, and no redraws.
- App memory: about 12 MB of our own at start and 35 MB with 7,000 rows. macOS reports up to 240 MB, but a program that only clears a Metal texture already shows 129 MB.

Still expensive, not fixed:

- **A hidden app probably draws at full cost.** After we asked macOS to hide it, it still used 4.5% of a core with 50 messages a second, but macOS didn't confirm that it was hidden. Neither our code nor the UI library checks whether the window can be seen.
- **The server writes far more than it stores.** 32 messages a second caused 0.9 to 1.5 MB of disk writes a second with a large database, mostly index pages. Saving less often would help, but delays chat.
- **Our SQLite library reads the whole table for `UPDATE` and `DELETE`** unless rows are named by `seq`, and for `max(seq)`. Look rows up with `SELECT` first.

To repeat it: run `bench/twitch.py`, a made-up Twitch. In a copy of the repository, point `server/reader.blood` at `127.0.0.1`, port 16667, without TLS. Build with `--release` and add channels named after their speed: `pm120_a` gets 120 messages a minute. Then `bench/cost.py 15 PID` shows what a process used over 15 seconds. Compare instructions (`minstr`) and wakeups (`int_wk`); CPU percentages change with how fast macOS runs the cores.

Not measured: battery use, a window covered by another, live chat over TLS, and Linux.
