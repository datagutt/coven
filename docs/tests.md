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

Not covered: a real account, whether Twitch's API treats `/me` as chat does, and several accounts in the real app (only in tests).

## AutoMod: passed against a made-up Twitch

Run on 24 December 2026 with the app driven by a script. `tools/try` now also pretends to be Twitch's EventSub, sends every event twice, and cuts off whoever breaks its rules.

- Held messages appeared above the message box with who, what and why. Allow put the message in chat, Deny didn't, and a message Twitch had already given up on said so.
- When another moderator decided, the message went away. With the pointer on the strip it only turned dim, and nothing moved until the pointer left.
- A flood of 100 kept the strip at its greatest height, and it scrolled.
- When the strip grew under a pointer at rest, its buttons stayed hidden until the pointer moved.
- The server followed when Twitch moved the connection, came back when it was cut, subscribed again a minute after Twitch ended the subscriptions, and stayed connected through 100 quiet seconds.
- A login without the new permission kept working. Settings asked to log in again, and that brought AutoMod back.
- After a restart, with `BLOOD_THREADS=2`, new held messages came in. Those from before were gone from Coven.

Not covered: a real account and real AutoMod events (the tests use the examples in Twitch's documentation), how long Twitch keeps a held message (we drop it after 5 minutes), and several accounts at once in the real app.

## Mod slider: passed against a made-up Twitch

Run on 24 December 2026 with the app driven by a script, against the pretend Twitch in `tools/try`.

- Dragged messages to Delete, to a 10 minute timeout and to a ban. The pretend Twitch got the right act for the right message or chatter each time. Starting on a name works too.
- Nothing was sent after a flick to the far end, dragging back to the start, Escape, a drag that began vertically, a drag in a channel the account can't moderate, or with the switch off.
- With about 7 new messages a second in that channel, the chat stood still through a 3 second drag, and the wheel didn't move it.
- When a message was deleted in the middle of its drag, or the server was gone, nothing was sent and the app said why.
- Clicking a message or a name, right-clicking and the buttons on a message work as before.
- In a 166 point wide split the words fit, and a ban still takes 320 points and a moment's wait.

Not covered: a real mouse or trackpad, dragging past the window's edge, notices (the pretend Twitch sends none), and a real Twitch account.

## The Mac app bundle and notifications: passed as far as nothing may be shown

Run on 24 December 2026 without opening a window or showing a notification, because the Mac was in use.

- `tools/bundle.sh` made a `Coven.app` for Apple Silicon that macOS's `codesign` accepts. Started without a window, it signed in and stayed connected. macOS's notification centre accepted it too; the plain program never asks for it.
- With alerts given by a script, five at once in two channels became two notifications. Uncovering the window set the Dock's number back to 0. The switches in Settings worked and were remembered.
- `tools/try/native.m` tries the native code with a window that is never on screen and a stand-in for the notification centre: asking for permission once, grouping, sound, taking notifications away, clicking one, and noticing a covered window or full screen.
- The tabs start at the left edge in full screen, in a picture.

What the app does with 50 messages a second on screen, release build. This one draws into memory, not into a window, and was told that it was covered:

| | Before | After, in view | After, covered |
|---|---|---|---|
| Million instructions a second | 80 to 83 | 81 to 83 | 11 to 13 |
| Part of a core | 1.1 to 1.8% | 1.7 to 1.9% | 0.5% |

What is left when covered is receiving and laying out messages.

Not covered: a real notification, its permission question and a click on one; the number on a real Dock icon; macOS reporting a real window as covered or in full screen; the cost of a real covered window; an Intel Mac.

## Merged channels: passed with two channels of a made-up Twitch

Run on 24 December 2026 with the app driven by a script. The messages were numbered across both channels, so a missing one would show.

- Two channels merged from the add bar showed every message in order, also after starting the app again with 200 messages of each and scrolling back to the first.
- After the server was stopped and started, both channels caught up in the right order, and the message being read stayed where it was.
- Sending, answering, banning, the user card and the right-click menu each used the message's own channel. Answering a message moved the message box, and the text in it, to that channel.
- One channel was moved to a split of its own, and another time closed.
- With 50 messages a second, the app ran 97 million instructions a second for two splits before this change, 96 after, and 91 with the two merged.

Messages go in the order in which the server got them. One that a platform delivers late is at the end, with its earlier time.

Not covered: channels on different platforms, more than two channels in the real app, a merged split on two real devices, and sending to all channels at once, which isn't built.

## Highlights, mentions and filters: passed against a made-up Twitch

Run on 24 December 2026 with the app driven by a script, at 1000 by 720 points and at 340 by 400.

- Added, changed and removed rules under Settings, and from the right-click menu. Rules changed from another device rebuilt the chat at once, and the message being read stayed where it was. With the server gone, the app says that rules can't be changed.
- Words were found whole and in any case: "cake" but not "cakes". A rule for one channel left the other alone.
- A message with the user's name, or answering them, was highlighted without a rule. Their own messages were not.
- Highlights are blue with an edge, subs orange. The tab and the channel list were blue for a highlight and orange for plain unread chat, also after the app was started again.
- Scrolled up while 700 messages and 300 hidden ones came in: "708 new messages", with the made-up chat's own 8.
- After 2,600 hidden messages in a row, the app loaded older ones by itself until there was something to see, and more when scrolled. A split with every message hidden says so.
- With 100 rules the app used 1 to 6% more instructions than with none, at 33 and at 51 messages a second. It stayed under 2% of a core.

Not covered: a real account, a second real device (a script stood in for it), and notifications: highlighted messages are only queued for them, and only tests have checked that.

## Logging in to Kick, sending and moderating: passed against a made-up Kick

Run on 24 December 2026 with the app driven by a script, and a small program that answers like Kick's login and API. Nothing was tried with the real Kick. The Kick channels and their messages were put in the database by hand, because this version can't read Kick yet.

- Said no on Kick's page, and the app said so. Then said yes, went through the page that asks whose Coven it is, and the account was there.
- Sent, answered a message, deleted one, timed out and banned with the buttons, unbanned from the user card, and used `/timeout` and `/unban`.
- Where the account wasn't a moderator, and when Kick turned a message down, the app said so. A message Kick refused stayed in the box.
- After Kick asked for fewer requests, the next message was refused without asking Kick. It went out once, when Enter was pressed again 10 seconds later.
- With a Twitch and a Kick account, each split used the one of its own platform.
- The login still worked after the server started again. Logging out removed it from the database and told Kick to end it.
- The logs of the server and the app had no tokens and no client secret.

Not covered: the real Kick at all, including its login pages, its limits and what its refusals say; several Kick accounts in the real app; and sent messages coming back through chat, which needs the Kick reader.

## Mod tools: passed against a made-up Twitch

Run on 24 December 2026 with the app driven by a script and the pretend Twitch in `tools/try`, which checks permissions as the real one does. Not yet tried with a real Twitch account.

- In a channel the user moderates: slow and followers-only mode, Shield Mode, an announcement, a shoutout, a warning by command, clearing the chat, blocking and allowing a term, the second page of terms, and approving and denying an unban request. A name in a request opened the user card, also for someone Coven had never seen write.
- In the user's own channel: a poll started, counted and ended; one prediction closed and paid out, another cancelled; a raid started and cancelled; a moderator added; an ad break started.
- Clearing the chat asked first, from the button and from `/clear`, and Twitch heard nothing until the answer. Paying out, cancelling a prediction and ad breaks ask too.
- Refusals from Twitch showed up in the panel, and what was typed stayed. `/raid` in somebody else's channel was refused and put back in the box.
- A login without the new permissions was told to log in again. After that the open panel filled itself in.
- The panel asked Twitch only for the page that was open. It asked again, every 5 seconds, only while a vote ran on the Votes page, and stopped when the vote ended or its split was closed.
- With the server gone a button said that nothing was done. After the server started again the panel worked.
- The pages for chat, votes and the channel fitted a window of 340 by 400.

Not covered: a real account; whether Twitch words a missing permission as its documentation does; subscribers-only, emotes-only and no-repeats in the real app; adding a VIP and removing a moderator, which take the same path as what was tried; votes that end by themselves; and changes another moderator makes while the panel is open, which show only when the page is opened again.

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

## Scrolling: passed in the scripted app

Run on 24 December 2026 with `tools/try`, at 1000x720, 340x400 and 320x240, with up to 20 messages a second. A script turned the wheel, dragged and pressed keys; no window was opened.

- The bar fades in when the pointer comes over a split or the chat is scrolled, and out afterwards. It lies in the margin, so text wraps the same and the buttons on a message stay clear of it.
- The thumb stayed exactly with the pointer, also away from the bar, while new messages came in and older ones were loaded. The text didn't jump. A click beside the thumb brought it there.
- 20 turns of the wheel at once scrolled exactly as far as they should. A sixteenth of a point upwards stopped following, the end started it again, and sideways did nothing. A wheel lets go of a chat that is held still.
- The wheel scrolled the chat from a name, the buttons on a message, the head of the split, the message box, the "new messages" button and the note that something was done. Over a user card only the card scrolled, also at its ends.
- Home, End, Page Up and Page Down worked. With text in the message box, Home moved the caret instead.
- With 31 tabs, the lines of tabs took at most a third of the window and scrolled. The chosen tab came into view. The channel list, the settings and all of a user card could be reached in the small windows.
- Following 20 messages a second, spread over two splits, cost the same as commit 32c0b85: 82 million instructions and 18 wakeups a second in both, or 83 million with the pointer over a chat.

Not covered: a real trackpad or mouse, how the fade looks in a real window, and the wheel over real emotes and badges, which the made-up Twitch doesn't send.

## Plugins: passed with a made-up Twitch and a made-up web

Checked on 24 December 2026 on an M3 Pro, and the server also in its Linux image, with one core and real pages.

- In the app: added [link-titles.js](../plugins/link-titles.js) and [dice.js](../plugins/dice.js), chose channels, turned them on and off. Titles showed under messages, `/dice 3d20` was answered. Notes, marks and hidden messages worked in splits, in a merged split and in a window 340 points wide. Notes that came 3 seconds late didn't move what was being read further up.
- A plugin that throws on every message was turned off, and Settings showed the error and its line. An alert became a notification while the window was hidden.
- Plugins, whether they are on, and their data were still there after a restart. The server stopped in 0.3 s while a plugin waited for a slow page, and left no process behind.
- The web, from Linux: example.com and YouTube worked. A certificate for another name, an expired one, and a name that leads to 127.0.0.1 were refused. From a Mac: a redirect wasn't followed, a 10 MB page was cut at 128 KB, and one that never answers was given up after 5 s.
- Plugins that loop, eat memory in five ways, sort or match forever, nest deeply or answer too much were stopped with a plain message. After the sandboxes were killed, the next command worked.
- A sandbox has one environment variable, `BLOOD_THREADS`, and nothing open but the pipes to the server. It takes about 12 MB, 114 MB at the worst.

Writing, moderating and the rest, with a made-up Twitch login, on the same day:

- [replies.js](../plugins/replies.js), added in the app and allowed to read and write in one channel: it answered `!hours` there once, not again within 30 s, and nothing in the other channel. Tab went through its words, with the cursor left at the end.
- A plugin wrote, set slow mode and timed someone out where the user is a moderator, and was told no where they aren't. What it wrote didn't wake it. The eleventh message in a minute turned it off, and the app said so. In a channel where the user isn't a moderator, its messages went out a second apart.
- `ctx.about`, `ctx.recent`, timers, a line in the menu of a message, coloured notes, and `fetch` with POST and headers worked. A dark blue was made lighter. The form in Settings fits in a window 340 points wide.
- WebSockets: texts went both ways. Of 500 that came at once, 10 a second were passed on. One of 40 KB ended the connection. Turning the plugin off closed it. With two open, the server stopped in 0.2 s.
- From Linux, over the internet: Twitch's EventSub sent its welcome, which needs no login. An expired certificate, one for another name, and a name that leads to 127.0.0.1 were refused.

What plugins cost, with about 100 messages a second for 15 s and a busy Mac (load 17 to 30). Delay is from the made-up Twitch to a client:

| | Delay, median | Delay, 99th percentile | Server, of a core | Sandboxes, of a core |
|---|---|---|---|---|
| None | 72 ms | 156 ms | 2.2% | |
| One that looks at each message | 101 ms | 477 ms | 3.3% | 4.8% |
| One that notes each message | 59 ms | 201 ms | | 4.1% |
| One that loops forever, turned off after 5 messages | 54 ms | 125 ms | | |
| The first and the last together | 69 ms | 202 ms | | |
| None again | 63 ms | 265 ms | | |

The delays differ as much between two runs without plugins as with them. A note came 2 ms after its message, 108 ms at the 99th percentile.

Not covered: writing and moderating with real accounts, plugins in Kick channels, which only have unit tests, the real clipboard and file dialog, many users with plugins at once, and a sandbox that is itself broken into: it is a process of its own without secrets, but runs as the same system user as the server.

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

- **The server writes far more than it stores.** 32 messages a second caused 0.9 to 1.5 MB of disk writes a second with a large database, mostly index pages. Saving less often would help, but delays chat.
- **Our SQLite library reads the whole table for `UPDATE` and `DELETE`** unless rows are named by `seq`, and for `max(seq)`. Look rows up with `SELECT` first.

To repeat it: run `bench/twitch.py`, a made-up Twitch. In a copy of the repository, point `server/reader.blood` at `127.0.0.1`, port 16667, without TLS. Build with `--release` and add channels named after their speed: `pm120_a` gets 120 messages a minute. Then `bench/cost.py 15 PID` shows what a process used over 15 seconds. Compare instructions (`minstr`) and wakeups (`int_wk`); CPU percentages change with how fast macOS runs the cores.

Not measured: battery use, a window covered by another, live chat over TLS, and Linux.
