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

## Search: passed against a made-up Twitch

Run on 24 December 2026 with the app driven by a script and made-up chat.

- Searched one channel and all channels, for words, a phrase and `from:`, and loaded older hits. Messages marked as removed were found and shown as removed. They were marked by hand in the database.
- Clicked a hit far older than the loaded messages. The chat showed it, marked, with its neighbours. Live messages stayed out until the newest was reached, by scrolling, with the button or with Esc.
- Scrolled from message 58 of a channel to the newest while more arrived. No gap showed where we looked, and the model's tests check it.
- With the server gone the search says so. After it started again it worked.
- In a window of 340 by 400 with two splits, the number of hits is cut short.
- Only in tests: Japanese, two people searching at once, a search closed while it runs, late answers, and searching only the user's own channels.

What it costs, on an M-series Mac that was busy with other work, release build, 300,000 messages in 16 channels:

| | Without | With |
|---|---|---|
| Size of the database | 136 MB | 158 MB |
| Disk writes for 30,000 new messages, 3 at a time | 1161 MB | 1183 MB |
| Instructions for the same | 19.7 G | 25.4 G |

- **An existing database is made searchable in the background.** The server listened after 0.02 seconds and was done after 31, using 5 seconds of processor time. It works in steps of 500 messages. Half take under 8 ms, one in a hundred over 56 ms, and the longest took 127 ms. Chat waits that long.
- **A search works in turns with chat in between.** A common word took 6 ms, a phrase of two common words 14 ms, and a common word with a rare one 30 ms in all. The longest turn was 31 ms, for 12 words. With 3 million messages the slowest search took 0.9 seconds in all, with one turn of 73 ms.
- Removing the index of 100,000 messages that are too old takes 88 ms, once.

Not covered: real chat, a real keyboard, Linux, and how much live chat is delayed while an existing database is made searchable. That is only known from the length of the steps.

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
