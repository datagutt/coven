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

### Everything Chatterino highlights

Run later on 24 December 2026 in the same way, with what the app would play and notify written to a log.

- Highlighted by a word, a phrase, a pattern, a chatter and a badge, on Twitch and by a badge on Kick, each in its own colour, in the dark and the light theme. A chatter who is never highlighted wasn't. Highlights that aren't mentions had no edge.
- First messages, subs, watch streaks, raids, announcements in their own colour, messages for channel points, the user's name, what the user writes, and a thread they had written in.
- Typed a pattern that is missing a `)`: the form said so at once. `(a+)+$` was turned off with a message, and the other highlights went on.
- Imported 159 highlights from a made-up Chatterino, with their colours, a sound file and the names never to be highlighted. A pattern that doesn't work, a sound from the web and a filter were named among what stays behind.
- The sound that belongs to a highlight was asked for, also for the chat in view when that is chosen. A channel without sounds still had its notification. A message that AutoMod held was told about.
- The list, the form and the page about notifications fitted a window of 340 by 400.
- With 159 highlights, 101 of them patterns, and 40 channels with 200 messages a second together, the app used 3.3% of a core, and 1.5% without the highlights: about 0.09 ms for each message. 300 turns of the wheel took 220 ms of processor time, and 250 ms without. The server used 2.8% and 2.7%.
- After whispers, filters and mentions were merged in, the same 159 highlights cost about 0.5 million instructions for each message, measured twice with and without them in the same run. 300 turns of the wheel took 270 ms, and 180 ms without. Typing was as quick.
- The highlight for whispers: turned off there was no notification, and with a colour a whisper shown in a chat had that. In the whispers' own split none has a colour.
- The split with mentions had what a pattern finds, also from before the app had them. With 160 highlights and 23,000 stored messages it found the only three there were, for about 0.9 seconds of the server's processor time.

Not covered: hearing any sound, on any system; the sounds and the file picker on Windows and Linux, whose code was only compiled; first messages, watch streaks and channel points from the real Twitch.

## Logging in to Kick, sending and moderating: passed against a made-up Kick

Run on 24 December 2026 with the app driven by a script, and a small program that answers like Kick's login and API. Nothing was tried with the real Kick. The Kick channels and their messages were put in the database by hand, because this version can't read Kick yet.

- Said no on Kick's page, and the app said so. Then said yes, went through the page that asks whose Coven it is, and the account was there.
- Sent, answered a message, deleted one, timed out and banned with the buttons, unbanned from the user card, and used `/timeout` and `/unban`.
- Where the account wasn't a moderator, and when Kick turned a message down, the app said so. A message Kick refused stayed in the box.
- After Kick asked for fewer requests, the next message was refused without asking Kick. It went out once, when Enter was pressed again 10 seconds later.
- With a Twitch and a Kick account, each split used the one of its own platform.
- The login still worked after the server started again. Logging out removed it from the database and told Kick to end it.
- The logs of the server and the app had no tokens and no client secret.

Later the same day the owner logged in to the real Kick, chatted and moderated, and all three worked.

Not covered: the real Kick's limits and what its refusals say; several Kick accounts in the real app; and sent messages coming back through chat, which needs the Kick reader.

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

## More mod tools: passed against a made-up Twitch only

Run on 24 December 2026 with `tools/try`, mostly at 1000x720. The made-up private API is `tools/try/private.mjs`. No real account was used.

Asked of the real Twitch, without a login: it accepted the names of all fields we read for a user's history, the log and predictions, and refused a wrong one. It answered that history and the log need a login.

- Settings explained the login before anything was asked of Twitch. Logging in as somebody else was refused, revoked at Twitch and not kept. The database held only the encrypted login, and neither the logs of the server nor of the app held a token.
- The user card showed comments and history, and a comment was added. The log showed the last actions, also in the user's own channel.
- A bet was sent once, and only after the question with the amount was answered. No amount, or more points than the account has, was refused without asking Twitch. A moderator's bet, and missing terms, gave a sentence and spent nothing.
- The page with bets asked Twitch 2 times in 33 seconds while a prediction ran. After a refusal it didn't ask again by itself.
- An integrity check, a changed answer, a 503 and a 429 each gave one sentence. After the 429 nothing was sent for a while. With the private API silent, a chat message still went out after 0.13 seconds.
- When Twitch refused the token and wouldn't renew it, only the second login ended, and the account still sent a message. The same happened after the server got another secret.
- After the server started again the second login worked, with no new login. **Turn off** removed and revoked only the second login; logging out of the account removed and revoked both.
- With `COVEN_TWITCH_PRIVATE=off` Settings and the user card looked as without it, and nothing was asked. Turned on again, the login was still there.
- The card, bets and log fitted a window of 340 by 400. In your own channel two of the six page names are cut short there.

Not covered: whether Twitch gives this login to Coven at all, how long it lasts and whether it can be renewed; whether any of it is answered without an integrity check; the requests that add a comment and place a bet, which the real Twitch has never seen from us; its real words in history and the log; and a bet that wins or loses.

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

## YouTube live chat, reading: passed

Run on 24 December 2026 without an account, against real live streams and against `tools/try/youtube.mjs`, a made-up YouTube that can give trouble.

- Read two busy streams, @KaiCenatLive and @TypicalGamer, for about 20 minutes over several runs: 19 requests and 300 kB a minute together, about 0.1% of a core and 16 MB of memory. YouTube asks for 10 seconds between questions, so chat arrives in batches.
- Asked at that pace, no message was missing compared with asking every 4 seconds, on five streams for one to three minutes.
- Added channels by handle, id and link to a video. An unknown one was refused. An offline channel, and one whose stream has chat turned off, showed as offline.
- All 32 channel emoji and member badges seen came through the server's picture cache.
- After a restart with 25 seconds of silence there were no doubles.
- With the made-up YouTube: "too many requests" for 40 seconds, a web page instead of an answer, errors, and no server at all. Each was asked again after 5, 10, 20 and more seconds, reading went on where it was, and nothing came twice. After 130 seconds of refusals the chat said how long it had been missing.
- A stream that ended showed as offline after 10 seconds, and its chat came back by itself after it started again.

Not covered: a real stream ending, consent pages and region walls, streams for members or adults only, gifted memberships (the test's answers are written after what others describe), and Linux.

## Logging in to YouTube, sending and moderating: passed against a made-up Google

Run on 24 December 2026 with the app driven by a script, against `tools/try/google.mjs`, which answers like Google's login and the YouTube Data API. Nothing was tried with the real ones.

- With the host's app: logged in, and Settings showed the channel and its handle. Without one, there was no login button, only the offer to use an app of your own.
- With an own app: a wrong ID was refused, the secret wasn't shown, the login and its messages went through that app, and removing it logged out and told Google.
- Two channels: the message box said which one it wrote as, and a click changed it. Logging one out left the other working.
- Sent, and the message came back through chat. Deleted, timed out and banned with the buttons, the menu, the slider and `/ban`, and unbanned with `/unban`. There was no Reply, and a week on the slider was a day.
- Moderating used the channel that is a moderator, also while the other one was chosen. With only the other one logged in, the buttons were gone once a message of its own had come back.
- A channel that wasn't streaming refused at once, and the text stayed in the box. After the stream ended and another began, the next message went to the new one.
- When the made-up Google said the units were used up, the app said so and when to go on, and the next try asked nothing. Chat went on.
- After the server started again, the logins, the own app and the count were still there.
- The ids Coven works out for chats and messages were the same as the made-up Google's, which works them out separately. The rule for chats also fits three real ones found in public.
- The logs of the server and the app had no tokens and no client secret. Settings and the refusals fit in a window of 340 by 400.

Not covered: the real Google at all, including its login pages and warnings, what its refusals say, what it really counts, whether it takes the message ids Coven works out (one public example fits, from 2020), and whether a ban's id lifts it; saying no on Google's page; and an own app beside logins made with the host's, which only has a test.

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


## Twitch, Kick and YouTube together: passed

Run on 24 December 2026 with the app driven by a script, against the made-up Twitch, Kick and YouTube.

- Logged in to Twitch and Kick. Each split wrote as the account of its own platform, and Kick got the message for the right channel.
- Merged a Kick, a YouTube and a Twitch channel in one split, with platform icons instead of letters. Subs, gifted subs, a raid, Kicks and a deleted message all showed there.

- The Docker image, with one CPU and 256 MB, read 12 Twitch, 5 Kick and 2 YouTube channels for 80 seconds without logging in: 1,459 messages, 33 MB of memory and 2.1% of a core on average. That is within [the target](decisions.md).

A YouTube stream with its chat turned off says "joining" for as long as it lasts, though the server's log says why.

A Kick streamer's number is never mistaken for the same number on Twitch, which has a test of its own.

## TikTok live chat, reading: not possible for a plain client, so not built

Tried on 24 December 2026 from a Mac, without an account, with the User-Agent `coven` and six requests in all.

- The address that says whether a creator is live, `www.tiktok.com/api-live/user/room`, refused all five channels asked for: 403 with nothing in it.
- The page `www.tiktok.com/@NAME/live` answered with "Please wait..." and a puzzle that a browser has to solve. We don't solve those, so we stopped there.
- So we learned neither who is live nor the number of a room, and without that number there is no chat to ask for.
- TikTok-Live-Connector and TikTokLive, the two best known libraries, don't get chat from TikTok alone either. Their code gets the start of every chat from Euler Stream, a company that signs requests and so learns which channels are read.

Tried again on 25 December 2026 from the same Mac, this time as Chrome, the way [Moltorino](https://github.com/EEVA-inc/Moltorino) reads TikTok, with a dozen requests in all.

- TikTok gave a guest cookie without an account, and with only that its chat address opened and answered for a made-up room number. So reading needs no signature, but the number of the room.
- The address that turns a name into that number still answered 403, with Chrome's own headers and with its way of opening a connection (curl-impersonate, Chrome 154). The page still answered "Please wait...".
- The owner found TikTok broken in Moltorino too, so it was dropped for now.

Not covered: chat from a real room, and other networks and countries.

## 7TV paints and badges: passed against a made-up 7TV, and read-only against the real one

Run on 24 December 2026 with `tools/try`, which now has a pretend 7TV (`seven.mjs`), at 1000x720 and 340x400. Paint images and badges came from the real cdn.7tv.app.

- Names got their paints in chat, in a merged split and in a user card: a striped and a plain gradient, a radial one and an image. Badges stood behind the others.
- A paint put on after someone wrote coloured the messages already shown, and one taken off gave the old colour back. A badge only shows on messages from then on.
- After 7TV cut the connection the server came back, asked for the same channels and heard what had changed.
- "Turn off" in Settings gave the names their own colours at once, and was remembered.
- The server followed two busy public Twitch chats through the real 7TV for 90 seconds. Some names came painted, and a badge came from someone's second message on.
- Tests use what 7TV sent on that day, with the people changed. In recordings of about 20 public channels, everything people wore had been described by 7TV.

Following 20 messages a second over two splits for 40 seconds, against commit 4f2becf. Four of the six chatters wore a paint, and two of those a badge:

| | Before | Paints on | Paints off |
|---|---|---|---|
| App, million instructions a second | 84 to 85 | 125 | 92 |
| App, share of a core | 1.6 to 1.9% | 2.0 to 2.4% | 2.0 to 2.3% |
| App, wakeups a second | 17 | 17 | 17 |
| Server, million instructions a second | 19 | 19 | 18 |
| Server, wakeups a second | 13 | 16 | 14 |

A painted name costs more because each letter is a text of its own. Where the rest comes from with paints off wasn't looked into; the badges still show then.

Not covered: Kick, which 7TV describes the same way but which has no chat here; 7TV's message that someone took something off, which never came in the recordings, so its form is Chatterino's; more than 166 channels, of which only the first 166 get paints; and a real window.

## Themes: passed in the scripted app

Run on 24 December 2026 with the app driven by a script and no window, against the made-up Twitch and Kick.

- Chat, the tabs, the channel list, Settings, the user card, the right-click menu, search, mod tools, held messages and the slider were looked at in Light, and most of them in High contrast and in a theme with Georgia, Verdana and square or normal corners. The default theme looks as before, by eye. A test checks the contrast of text in the three themes that come with the app, and of names on plain, striped, highlighted and event backgrounds.
- On the page about themes: chose colours by dragging and by typing, chose a font, changed the layout, undid it, saved, and saw it in the made-up chat before it was saved. In windows of 340 by 400 and 340 by 620 nothing overlapped.
- A theme changed from another connection of the same user showed at once. The app started without the server in the theme it had last. "This Mac only" left the server's choice alone. Following the Mac switched between two themes, with a pretended setting.
- Scrolled up in a single and in a merged split, then changed to a theme with another font, size, spacing and indent and back: the same message stayed at the top, and going back gave the same picture.
- One channel had its own background, alone and merged with another. Its text stays readable whichever theme is chosen, after it first didn't.
- Deleted messages were struck through and hidden, and stripes stayed in step.
- Copied a theme and pasted it. Pasted text that is no theme, and one with an address as font, an address as colour, a size of 9999 and a name with control characters: only what was right remained. The server has a test for the same.
- A theme with fonts this Mac doesn't have used the Mac's own, and the page said so.
- A second user shared a theme; the first saw it, tried it and saved it.

What it costs, with 50 messages a second on screen in two splits, next to commit 89a7b7b at the same time on the same Mac, four times 15 seconds:

| | Before | After |
|---|---|---|
| App, million instructions a second | 123 to 129 | 124 to 128 |
| App, wakeups a second | 17 to 18 | 17 to 18 |
| Server, million instructions a second | 31 to 38 | 32 to 34 |
| One step of the text size with 5,000 rows, million instructions | 528 and 616 | 484 and 597 |

Stripes, lines between messages and indent together add about a tenth. Going through ten themes with other fonts and sizes left the app with about 25 MB more memory in use, and going through the same ones again added almost nothing.

Not covered: the app in a real window, so also its title bar's light or dark look and hearing from macOS that its setting changed; two real devices. With a wide font at a large size, three splits in a window of 340 points cut the button "Deny".

## Translation: passed in the scripted app, with macOS's own translation

Run on 24 December 2026 with `tools/try` on an M3 Pro with macOS 27.2 and Apple Intelligence, at 1000x720 and 340x400, into Norwegian. The chat was made up; the translations were real.

- With a split's switch on, messages in Spanish, German, French, Russian, Japanese and English got a translation under them. Norwegian, "gg wp ez" and unclear slang got none. The switch was remembered after a restart, and turning it off took the translations away. It also worked in a merged split.
- "Translate" in the menu showed "Translating…" and then the result, and "Hide the translation" took it away. A Norwegian message was answered with "That is already in Norwegian Bokmål."
- At the bottom, the newest message stayed in view as translations came. Scrolled up, the message in the middle stayed exactly where it was, also when the switch was turned off. While the pointer held a moderated chat, translations waited.
- With 20 foreign messages a second in two splits, both stayed at the newest and took turns. macOS manages two or three a second, so most were gone before their turn.
- With the switch off, that flood cost the same as commit 4f2becf: 103 million instructions a second against 102, and the same memory. With it on in both splits it was 830 million, and 9% of a core.
- A translation took 0.5 to 0.9 seconds, and the first in a language up to 2.5. macOS itself holds the main thread for 10 to 25 ms the first time a language comes up.
- In 1,607 public messages from English Twitch channels, 7 different ones were taken for another language, and 2 of those were.
- A build that asks for macOS's older translation, for which nothing was downloaded, said that macOS must download Spanish first. Settings then named the languages, with a button. Nothing was downloaded.
- A clean checkout built with only the command line tools. Apple's Translation library is linked so that the app starts without it.

Not covered: starting on macOS older than 26, where nothing should be offered; an Intel Mac; a Mac without Apple Intelligence, apart from the build above; downloading a language and using it afterwards; whether the button opens the right page of System Settings; a real window and mouse; watching the network while translating. That the text stays on the Mac is what Apple's documentation says.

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

The merged Linux image, with one CPU and 256 MB, had 19 real channels open on Twitch, Kick and YouTube for two and a half minutes, 12 of which were talking. It used 38 MB and about 1% of a core, without plugins turned on.

After merging, a plugin also noted and marked messages in a made-up Kick channel, beside painted names.

Not covered: writing and moderating with real accounts, writing on Kick and YouTube, the real clipboard and file dialog, many users with plugins at once, and a sandbox that is itself broken into: it is a process of its own without secrets, but runs as the same system user as the server.

## The server's pages: passed in Chrome without a window

All nine at 1440x900 and 390x844: the front page, both kinds of invite, a login's question, its two ends and a wrong address there, an address with no page, and the app's own. Nothing was cut or scrolled that needn't, the button worked, and Chrome loaded nothing but the page. Logging in to Kick in the scripted app still worked.

Not covered: other browsers, and a very long name.

## Settings in coven.toml: passed on a Mac and in Docker

- The server took its port, address and `keep_days` from the file, and a port in the environment won over it. It started without a file too.
- An unknown setting, a wrong number of days, broken TOML, a file it may not read and a missing file named by `COVEN_CONFIG` each stopped it with the reason. Tests check that what is in the file isn't told.
- With messages of 200, 91 and 89 days, `keep_days = 0` kept all, 100 erased the first and no setting the second.
- In Docker it read the file from the folder `compose.yaml` shares with it. `docker compose` itself only checked its own file.

Not covered: Docker on Linux with a file that only its owner may read, which should stop the server with "Permission denied".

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

## Settings in pages: passed in the scripted app

Run on 24 December 2026 with `tools/try`, against the made-up Twitch, at 1000x720, 640x480 and 340x400. No window was opened.

- Every page was looked at in all three sizes, and nothing overlapped or was cut off. In the narrow window a button opens the list of pages in place of the page.
- Logging in to Twitch, the explanation of the second login, adding a rule and making an invite link worked on their new pages.
- A search showed the settings it found, ready to use, under the name of their page. A search for nothing we have said so.
- Up and down went through the pages, also with the keyboard in the search field. In a rule's text box they left the page alone.
- With the server gone, removing a rule said why it couldn't at the bottom of the window.
- A test draws every setting and finds each by what is written there.

Not covered: a real keyboard, and the look with Kick accounts or many rules.

## Emote lists and the picker: passed in the scripted app, with made-up emotes

Run on 24 December 2026 with `tools/try`, against a made-up Twitch, Kick, YouTube, 7TV, BetterTTV and FrankerFaceZ. A channel had 1,500 emotes on 7TV, 150 on BetterTTV and 80 on FrankerFaceZ, and the account 1,433 on Twitch from 40 streamers. No window was opened.

- The picker was looked at in Dark and Light, at 1000x720 and 340x400. Moving, wide, small and see-through emotes looked right, and one 256 wide took seven places.
- Search, the arrows, Enter, Escape, Shift and a right-click worked. What was chosen came where the cursor had been.
- When the first favourite added a tab and a line of tabs, what was under the pointer stayed there.
- Kick got `[emote:ID:NAME]` for its own emotes. In a merged split the picker followed the channel the box wrote to. YouTube had only emoji.
- With a login from before this, everybody's Twitch emotes were there, the picker said to log in again, and Settings said why. Emotes without a picture showed their name.
- A favourite from a second device, a script, came to the app at once.
- Scrolling through all 1,870 emoji drew each. 🫡 is cut in half, in the message box too: our UI library cuts pictures wider than their letter.
- Scrolling fast through thousands of emotes asked only for pictures where the grid stood still, six at a time.

What the lists cost, against the version before:

| | |
|---|---|
| Sign-in, median of 30, three times | 1.2 to 1.5 ms before, 0.6 to 1.5 ms after, and 42 bytes more. Lists aren't sent then |
| First channel written in | 72 kB in 2 ms, 5.6 kB of it for all channels |
| The next such channel | 66 kB |
| The account's own emotes | 48 kB. Real ones have longer numbers, so about half as much again |
| Putting 4,808 emotes together, with a release build | 0.7 ms, 0.3 ms to lay them out, 0.5 ms for a search |
| Memory, idle | app 40.2 MB after 39.8, server 17.2 MB after 15.4 |

| Millions of instructions a second | Before | After |
|---|---|---|
| App, idle | 2.8 | 3.0 |
| Server, idle | 0.8 | 0.8 |
| App, 40 messages a second with moving emotes | 290 to 292 | 298 to 300 |
| Server, the same | 43 to 59 | 45 to 59 |
| App, the same with the picker open | 294 | 380 |

macOS's memory number for the app rose from 152 MB to 274 MB while scrolling through all emoji, and was 198 MB after closing the picker.

Not covered: a real account, so also how many emotes Twitch says one has, and what Kick does when someone who isn't a subscriber sends a subscriber's emote. A real pointer, trackpad and keyboard. Pictures that come slowly. Kick's website, whose list of emotes isn't official and may change; its real answer was read once.

## Suggestions and commands: passed in the scripted app

Run on 24 December 2026 with `tools/try`, against the made-up Twitch, at 1000x720 and 340x400, in Dark and Light. No window was opened. The pictures of emotes came from the real Twitch and 7TV.

- `:ke`, `@` and `/` opened the list above the message box, over the end of the chat, without moving it. It was looked at in a wide and a narrow split and, in Dark, in a merged one, where it is for the channel written to.
- Arrow keys and Enter, Tab and a click each took a suggestion. The wheel turned the list and not the chat. The list closed when the keyboard went elsewhere, and after Escape it stayed closed while the word went on.
- With the list closed by Escape, Enter sent `:keep` as written. That Enter also sends what was written under an open list with nothing chosen is checked in tests only.
- Tab without a list went from `k` to Kappa and Keepo, and Shift-Tab back.
- `/timeout ` showed what comes next, and names and times were completed there.
- `/mods`, `/vips`, `/marker`, `/block`, `/unblock` and `/color` reached the made-up Twitch, and their answers were shown. A colour Twitch refused stayed in the box, and so did an unknown command.
- `/clearmessages` emptied one chat, and `/popout` asked for the right page. `/user` with half a name said that there is nobody to show.
- A command `/hug` was made in Settings and sent as `/me hugs @Ada`.
- Tests cover the order, the keys, which commands are suggested to whom, filling in the user's own commands, and that the server refuses the wrong ones.

Measured in a release build on an M3 Pro, with 5,000 messages loaded, 5,000 different emotes in them and 2,000 people, three runs:

| | Time |
|---|---|
| The first letters of a word, which gathers what there is | 0.8 to 1.4 ms |
| Each letter after that | about 0.06 ms |
| Tab without a list | 1.3 to 3.4 ms |

Not covered: the real Twitch, Kick or YouTube; Kick's popout page, whose address was not opened; a real keyboard, and writing with an input method; plugins' commands in the scripted app (only in tests); the user's own commands reaching a second device (only in the server's tests).
## The message box: passed in the scripted app

Run on 24 December 2026 with `tools/try`, against the made-up Twitch, with one channel, three splits and two merged channels, at 1000x720, 500x600 and 340x400, in Dark and Light. No window was opened.

- Text wrapped and the box grew to six lines, then scrolled with the caret and the wheel. With the chat scrolled up, the message being read stayed where it was; at the end, the newest stayed in view.
- Pasted line breaks became spaces, and what was typed right after pasting came after it.
- Moving, selecting, deleting, copying, undo, ↑ and ↓, ⌃Enter, a double and a triple click, and a drag over two lines did what they do on a Mac. Made-up input method events showed underlined text and then the finished text.
- What was being written was there after the app was stopped and started.
- The second "hi" in a row was sent with an invisible character, and arrived. A message Twitch refused came back into the box with the reason above it.
- The box said that the account was timed out, with the time left, or banned, and which modes the chat was in. In slow mode it counted down.
- A right-click on a name wrote it, ⌘R answered the last mention and then the one before, and Escape stopped answering. In merged channels the box moved to the channel of the mention, with its text. A double click copied a word.
- Escape now closes the right-click menu, which it didn't, and the next key is written in the box.
- With both turned on, emotes showed as pictures except at the caret, and macOS marked misspelled English and Norwegian words in one text, but no emotes.

From key to picture beside 50 messages a second in two splits, 100 letters three times. Other work kept the Mac busy, so compare only roughly:

| | Median, ms | 95%, ms | Worst, ms |
|---|---|---|---|
| Before, one line | 4.1 to 4.4 | 5.3 to 10.2 | 9.9 to 22.6 |
| Now | 4.5 to 4.6 | 7.1 to 8.1 | 8.0 to 9.3 |
| Now, with pictures and spelling, in a longer text | 4.7 to 5.3 | 5.8 to 7.6 | 6.7 to 8.1 |

Not covered: a real keyboard, dead keys, a real input method, VoiceOver, the shape of the pointer, and a real Twitch account, so whether Twitch still accepts the invisible character. Chat modes and timeouts are only known on Twitch. 

## See-through windows: drawing passed in the scripted app, the glass itself not seen

Run on 24 December 2026 with `tools/try`, against the made-up Twitch, at 1000x720 and 340x400, in the dark theme and in a copy of the light one. No window was opened, so macOS's glass was never seen. The pictures have the app's own transparency, and a small program put them on white, black and a colourful pattern the way macOS should.

- *See-through* on the page about themes changed the whole window and the made-up chat at once. Undo went back a step and Forget to solid. A pasted theme brought its value with it.
- At 100% the tab bar, channel list, chat, search, Settings and the page about themes were each 80% solid. Striped and subscribed rows were at most a few percent more. Menus and the message box were solid. No lines showed between rows.
- With the Mac acting as if it reduced transparency everything was solid, and the page said why. A theme that follows the Mac's light and dark changed between solid and see-through with it.
- Tests check that text in the three built-in themes has a contrast of 4.5 over pure white and pure black at every step, and that every part of the chat, Settings and sign-in has one clear surface.

What the app itself used, solid and see-through in turns, three times 12 seconds each:

| | Solid | See-through |
|---|---|---|
| Nothing said, instructions a second | 2.8 million | 2.8 million |
| 50 messages a second in two splits, instructions a second | 145 million | 144 million |
| The same, processor | 4.1 to 5.8% of a core | 4.4 to 4.6% |

Memory was the same within what it grows by itself with more chat.

Not covered: the frosted glass in a real window, and what macOS spends on blurring it, which is not the app's own; the real *Reduce transparency* switch (macOS's answer and a made-up change notice were tried); full screen; OBS, where the README goes by Apple's documentation and OBS's source; macOS before 26; Linux and Windows.

## A server on the user's own computer: passed in the scripted app, with a made-up Twitch

Run on 24 December 2026 on an M3 Pro with `tools/try` (`alone`), with folders of its own, in Dark and Light and at 340x400. No window was opened and nothing was put among the Mac's real login items.

- One press on "Use this computer" signed in, with a user named after the Mac's. A second device joined over the network by the link from Settings, with the Mac's `.local` name, on the same Mac.
- The app was quit and killed: the server went on, and the app joined the same one afterwards. With "Keep reading" off, the server was gone at once in both cases.
- The server was killed: a new one had the chats back in 1 second. After five starts within two minutes the app stopped trying and offered "Try again". A server that was frozen, not dead, was replaced after 65 seconds.
- Two copies of the app with one folder shared one server. A second server on the same folder refused to start.
- With its port taken, the server took another for that run and went back to its own at the next start.
- A database from a newer Coven, a broken one and a missing `coven-server` were each named in the line above the chats. The databases weren't changed.
- A new build of the server took the place of the running one. With the server's file deleted, the running one ended within 2 minutes.
- With a made-up home folder, the file that starts the server at login passed `plutil -lint`, came and went with the switch, Stop, Start and deleting Coven, and its command started a server that the app joined.
- The made-up Twitch took each refresh token once and no secret. The login outlived three restarts of the server. When Twitch had forgotten it, "Log in again" showed beside the tabs and in Settings.
- `tools/bundle.sh` put both programs in `Coven.app`, and `codesign` accepted it. The scripted app and its server ran from inside such a bundle.
- The real Twitch gave the server a login code for Coven's own app, without a secret. The login wasn't finished.
- Moving as the README says: the copied database, in an ordinary server, had the 20 channels, and `invite NAME` let its user back in.

The bundled server with 20 real public channels, in a quiet hour (two messages a second at most):

| | |
|---|---|
| Memory | 26 MB resident when idle, 50 MB with the channels; macOS counts 28 MB as its own |
| Processor | 0.4% of a core over 90 seconds |

Not covered: a real login, and so a real refresh token; macOS starting the server at login, and the notice it shows; the question of macOS's firewall, which was off; another computer on the network; the computer going to sleep; Windows.

## The app on Linux: passed on X11 and Wayland without a screen, drawn in software

Run on 24 December 2026 in a Debian 13 container on arm64, against the made-up Twitch, Kick and 7TV of `tools/try`. X11 was Xvfb with openbox, Wayland was sway and labwc without a screen, and Mesa drew in software. A made-up pointer and keyboard clicked and typed. The 376 tests passed there and on a Mac.

- The chat, three splits, the user card, emotes, emoji, suggestions, Settings and themes looked as on the Mac, but for the font and the space for the Mac's window buttons. Seen at 1000x720 and 340x400, in Dark and Light, on X11 with 192 dpi and on Wayland at scale 2. Coven makes things at most 1.6 times as large on X11, because the UI library stops there.
- A right-click opened the menu, wrote a name, and with Shift answered. A double click copied a word. *Open on Twitch* started a stand-in for `xdg-open` once, with the address as its one argument.
- All shortcuts in the README were pressed on X11, and the message box's keys, with copying and pasting of emoji and Japanese. On Wayland the box took text with å, and Ctrl+, opened Settings.
- Japanese, Korean, Arabic, Hebrew, Thai and Hindi came from other installed fonts, and emoji were in colour.
- Where Wayland's desktop draws no title bar, which was made up by hiding that part of sway and labwc, Coven drew its own. Moving, resizing at a corner and an edge, a double click, and the three buttons worked.
- Notifications showed in dunst and mako. A click brought a minimised window back at the right channel, on Wayland only with mako: dunst 1.12 doesn't pass on the leave to do so.
- A made-up portal changed light and dark while the app ran, and its file dialog added a plugin. Without a portal, without anything that shows notifications and without D-Bus, the app ran and said what is missing.
- Minimised on X11 the app used about 0.4% of a core.

The server on one's own computer, with a made-up home folder:

- One press on *Use this computer* signed in, and a public Twitch channel could be added. The server went on when the app was closed or killed, and the app found the same one again. With *Keep reading while Coven is closed* off, it ended with the app both times. Stop stopped it.
- The file in `~/.config/autostart` came and went with those switches, and passed `desktop-file-validate`. GLib started the server from it, also from a folder with spaces, quotes, `$` and `%` in its name. One that a desktop had turned off stayed off. With `COVEN_HOME` set there was none.
- The package that `tools/release/linux.Dockerfile` builds on Debian 12 was installed on Debian 13. The app started from it, and its server too.

Not covered: a real graphics card, Nvidia, a real screen of any kind, and how smooth the app is; an Intel or AMD computer, but for the tests on GitHub; input methods and dead keys; GNOME's and KDE's own desktops, portals and notifications; a desktop starting the server at login; emoji fonts of the newer vector kind, which show in one colour; whether another window covers Coven, which neither X11 nor Wayland tells, so it goes on drawing. Mesa's software driver in Debian 12 can't draw the window.

## The app on Windows: passed on GitHub's Windows, under Wine and by the user

On 24 December 2026 GitHub's Windows Server 2025, without a graphics card, passed all tests, built the app and the server, and ran `tools/release/try-windows.ps1` on what it built. The pictures it took were looked at.

- The installer ran without an administrator, and again over the running app. *Use this computer* started the server and signed in with one press. The login entry's command started the server alone. Removing Coven stopped it and left the messages.
- A real Twitch chat came in over Windows' own TLS, with badges, emotes and emoji in colour.
- The title bar had the theme's colours and the window Coven's icon. No console window was in the pictures.
- A plugin could be read in the server's sandbox.

Later that day the user tried the app on a Windows computer and said that it works. What exactly they tried wasn't written down.

The same day, programs built for Windows on a Mac ran in Wine 10 in a container without a screen, which drew in software through vkd3d-proton and DXVK. They were built with the open mingw headers instead of Microsoft's. The Twitch was the made-up one of `tools/try`.

- The app started from a folder with a space and an Å in its name. One press on *Use this computer* started the server and signed in, and a channel could be added. Messages came with emotes, emoji in colour and local times, and each one woke the window.
- A right-click opened the menu. *Open on Twitch* started the browser's stand-in with the right address. Typing, Ctrl+A, Ctrl+X and Ctrl+V worked in the message box. The file dialog added a plugin, and the plugin ran.
- Changing Windows between light and dark changed the app at once. The list of fonts had the installed ones.
- A notification showed, also from a minimised window. A click on Coven's icon beside the clock brought the window back; for a click on the notification itself the message was made up.
- Minimised, the app used about 0.5% of a core.
- Connections: public sites answered over TLS. TLS 1.1, and certificates that were out of date, for another name, self-signed or from an unknown issuer, were refused.
- The server went on when the app was closed. With *Keep reading while Coven is closed* off it ended when the app was killed. The login entry came and went with that switch, and its command started the server.
- The installer, made with Inno Setup 7.0.2 as a 64-bit program because the Wine there runs no others, installed without questions and put Coven in the Start menu. Run again while the app and its server ran, it closed both and replaced them. Removing Coven while both ran took away the programs and the login entry, and left the messages.

Not covered: Windows 10 and 11, a graphics card and a real screen; Windows' own notifications, input methods, and warnings about unsigned files; whether a console window flashes anywhere; screen readers; several screens with different scales; Windows on ARM; logging in to an account. The file dialog and opening a page were tried through a library that has been replaced since (`client/native/files_windows.c`).

## Import from Chatterino: passed, with made-up settings

Run on 24 December 2026 on an M3 Pro with `tools/try`, in Dark and Light and at 340x400. No window was opened. The files have the shapes that the source of Chatterino 2 and of its fork with Kick writes, as it was that day, and the older shapes it still reads. Nobody's real settings were tried.

- Someone without channels but with Chatterino saw the offer beside *Add a channel*. Their tabs came over with order, splits and sizes, from the main window and from another one.
- Beside three channels that were there already, 6 new channels, 4 tabs, 4 highlights, 1 ignored phrase and 3 commands were added. A second time added nothing. The server gave the same tabs to another connection.
- 200 channels came over in 100 tabs. The server was killed when it had 61 of them, and started again soon after: the rest came by itself, and nothing came twice.
- With the files in another folder, choosing one found the others. A `settings.json` that was cut in half gave a message, and the tabs and commands came over without it.
- The made-up `settings.json` had tokens for Twitch and Kick and a key for uploading pictures. Afterwards none of them was in the server's database, the logs or the app's files. A test also looks for them in what the app keeps, draws, says and sends, with a whole file and with broken ones.
- The tests passed on the Mac and in a Debian 12 container on arm64, where the app was built too. `files_windows.c` compiled with mingw.

Not covered: real settings; the system's dialogs for choosing one of the files, on any system; Windows and Linux beyond building and the tests; real channels, and so how long Twitch takes to let the server into 100 of them. The server can't tell that a channel's name is gone, so such a channel is added and stays empty.

## Tabs at any side: passed, in pictures and without a real window

Run on 24 December 2026 on an M3 Pro with `tools/try`, at 1000x720, 700x420 and 340x400, mostly in Dark and in part in Light. No window was opened: where macOS puts its buttons was drawn into the pictures afterwards.

- Top, Left, Right, Bottom and hidden were looked at with 1, 4 or 5, and 40 channels, five splits side by side, a merged split of four, text at 20 and 22, and a wide font in a see-through theme. Nothing lay under the window's buttons, and names that were too long ended in "…".
- Choosing a side in Settings moved the tabs at once. ⌘B hid and showed them, a click on *Tabs* brought them back, and the gear opened Settings.
- At the sides, clicks, ⌘1, ⌘9, ⌃⇧Tab and the wheel chose and scrolled among 40 tabs. A line between two splits followed the pointer with the tabs at the left.
- The bar for adding a channel, a failure, a lost server, search, the list of emotes, suggestions, the menu of a message, the user card and the mod tools were each seen at one side or more, most of them at 340x400 too. In full screen no room was kept for the window's buttons.
- A `look.json` from before, with the channel list open, gave tabs at the left.
- Someone without channels imported from a made-up Chatterino with its tabs at the left, and Coven's went there. The offer to import fitted at all four sides, also at 340x400.

The same day the user moved a real window on macOS by its top edge with this build.

Not covered: Linux and Windows, with and without Coven's own title bar; a screen reader, but for the names in the tests; *Log in again* at the sides; the user card at 340x400.

## Links in messages: passed

Run on 24 December 2026 on an M3 Pro with `tools/try`, where the address is written to a log instead of opened.

- Links with `https://` and without, one in brackets, and one of two lines were coloured and underlined; `node.js` was not. A click opened the right page, also on the second line. A click beside one opened nothing.
- The menu of a link had *Open link* and *Copy link* first.
- Tests: names of other pages before an @, letters that look like others, signs that turn the writing around, and other kinds of addresses are no links.

Not covered: the browser itself, on any system, with this kind of link.

## Ignores and nicknames: passed, against a made-up Twitch

Run on 24 December 2026 on an M3 Pro with `tools/try`, at 1000x720 in Dark and Light and at 340x400. No window was opened.

- A word and Enter hid the messages with it. A pattern without its `)` was refused with the reason while it was typed, and the form stayed. `(\w+)ing` with `\1in` made "chatting" "chattin".
- Two emotes stayed in their places in a message where three things around them were replaced. An answer to a hidden message said "Replying to a hidden message", and what was replaced was also replaced in the line above an answer.
- Somebody blocked on Twitch before the login was hidden after it, also after the server was started again. *Block* in a user card asked once more, then hid them. The list in Settings had both. With *Where I am a moderator* they showed in that channel.
- A login without the new permission said so under *Accounts* and *Ignores*, and blocking said to log in again.
- A nickname stood before messages, in mentions with that chatter's colour, in answers, in search and at the top of the user card, with the real name under it. `@Bert` and Tab wrote the real name.
- A search found a hidden message as it was written.
- The import brought over 4 ignored phrases, 2 nicknames and what happens to blocked people from a made-up Chatterino, and left out a pattern that doesn't work.
- With 50 words, 50 parts of words, 50 patterns and 150 nicknames, and 200 messages a second in three splits, a letter took 4 to 5 ms from the key to the picture, as without them. 300 phrases, 100 of them patterns, and 170 nicknames cost 36 µs for each new message in a release build.
- Tests: Chatterino's own examples of replacing, the old rules that hid messages, broken and slow patterns, the order of the lists, several devices, block lists of more than one page, and notifications.

Not covered: a real Twitch account and its block list; a block made on Twitch's site while Coven runs; notifications on the screen; 40 busy channels at once, where changing a list looks through all unread messages again; Linux and Windows.

## Whispers: passed in the scripted app, with a made-up Twitch

Run on 24 December 2026 on an M3 Pro with `tools/try`, mostly at 1000x720, with some pictures at 340x400 and in Light. No whisper was sent to the real Twitch. `twitch '/try/whisper?who=ada&text=hi'` makes one come in; the top of `tools.mjs` says which texts are refused.

- Whispers came in twice each, as Twitch may send them, and showed once, with one notification. The envelope got its dot. With notifications for whispers off there was none, but still the dot. Of 60 at once there were two notifications.
- `/w`, `/r `, the user card, a click on a name and an own command (`/dm` with `/w {1} hi`) each sent to the right person. From a chat the app says "Whispered to Ada."
- Refused, each in plain words and with the text left in the box: no verified phone, the recipient's settings, a suspended sender, a recipient who is gone, too many, a text Twitch blocks, a name nobody has, oneself, and text without `/w`.
- Two whispers that came while the app was closed were there when it started, with the dot.
- They were looked at in a tab, beside chats, in a merged split and in every chat, with Twitch's emotes as pictures, and with the tabs at the left.
- A second user of the server asked for everything a client can about the whispers: opening, older, newer, around each of 199 numbers, searching here and everywhere, and sending with the first user's account. They got no whisper. A plugin that logs all it sees, on in every channel, logged the chat and no whisper, neither one that came nor one that was sent from that chat.
- The whispers' text was in no log of the server or its table of messages or search index. Logging out emptied the table, and took the split and the envelope away. SQLite's journal beside the database still had the words until it is written over, as with messages.
- A login from before could read chat, and was told to log in again for whispers, in Settings, in the split and on sending. After that they came.
- The import from a made-up Chatterino brought the split with whispers and `/dm`.
- After ignores and nicknames were merged in: whispers from somebody blocked on Twitch, and from somebody hidden with the menu of a whisper, didn't show, gave no notification and no dot. A nickname stood on either side of the arrow. A database without the whispers' table got it when the server started, and kept its messages and ignores.
- With 100 messages a second in two chats and 60 whispers, the app used 227 to 229 million instructions a second with whispers off in the chats, and 229 to 230 with them on.

Not covered: the real Twitch, so its real refusals, their words, and how soon whispers come; two logins at once in the app; a notification on screen; searching a merged split that has whispers; Linux and Windows.

## Earlier messages from recent-messages.robotty.de: passed

Run on 24 December 2026 on an M3 Pro with `tools/try`, which has a pretend service that logs every question, and with five questions to the real one. No window was opened.

- Off, as it is from the start: channels were added and the server was restarted, and the pretend service was asked nothing. The same with the app's own server, before the switch under *This computer* was turned on and after it was turned off again.
- On: one question for each Twitch channel, about a second apart, and none for Kick. The messages from before came above the live ones, with a sub and a removed message marked as such.
- The server was stopped for 10 to 13 seconds. The messages sent then came in between, in order and none twice, and the line about the gap says where they are from. For Kick it still says that they are missing.
- With a highlight that notifies, messages sent while the server was stopped were highlighted and gave no notification. The next live ones did. A highlighted message from before the channel was added didn't colour its tab.
- Together with ignores: of two messages with a highlighted word sent while the server was stopped, the one with an ignored word was hidden and the other coloured. The tab showed that there was something new but no mention, also after the app was started again. The same word said live gave both a mention and a notification.
- With the service down there was one question and one line in the log for each channel, and chat went on. With a slow one, what the user was reading higher up stayed where it was when the messages came.
- 20 channels with 800 recorded messages each and 50 live messages a second: a live message took 56 to 60 ms to reach a client in the middle and 202 ms at most, against 53 to 59 and 187 without fetching. The server used 64 MB of memory instead of 41 to 44, and about 0.05 seconds of a core for each channel. 40 channels were asked for in about 42 seconds, and the server used 74 MB.
- The real service: a channel that was off the air gave 800 messages. A live one gave 788, and after the server had been stopped for 26 seconds it gave the 5 that were missing. All were in order and none came twice.
- The settings were looked at in Dark and Light, at 1000x720 and 340x400.
- Tests, with recorded messages whose names were changed: bans and removed messages from the gap, answers that are cut, too long or not what was asked for, a channel lost again before the answer, `keep_days`, and finding the messages with search.

Not covered: how long the real service puts up with many channels, as it names no limit; a real channel whose owner doesn't want to be there; a ban of the user's own account during a gap, after which Coven only learns at the next message that it can't write; the server in Docker with this turned on. That plugins don't run for these messages follows from how they are stored, and wasn't tried with one. In a merged split of several Twitch channels, the messages from before come channel by channel and not mixed by time.

## Filters for splits, and search terms: passed, against a made-up Twitch

Run on 24 December 2026 on an M3 Pro with `tools/try`, at 1000x720 and 340x400, in Dark and Light. No window was opened. `twitch '/say?…&badges=moderator/1&tags=first-msg=1'` gives a message badges and more.

- A filter made by clicking *Mods and the streamer* said "Shows 1 of the last 302 messages in modded." while it was made. A misspelled `contains` was refused with the reason and its place in colour. A click on an example or a name in the help put it in the filter.
- Put on with a right-click on a split's title or with *Filter* in it, that split showed the mod's message only, and the split beside it all. The title said *Filtered*, or had a funnel where there was little room. *Show everything* took it off. A merged split could be filtered too, and so could one with whispers.
- The app was started again: the filter was still on, and the split went back through 300 messages by itself to the mod's.
- With 2,500 messages after that one, it stopped by itself after 10 pages and said to scroll up. One turn of the wheel found the message. A new one from a mod came below it.
- `badge:mod` and `has:link` found what they should, also among whispers, and `is:highlighted` was refused in words. A click on a hit that the filter hides said so.
- The import from a made-up Chatterino brought one filter, left out one with a mistake and named it, and put the first on the split that had it there.
- With 100 messages a second in one chat, the app used 124 to 126 million instructions a second without a filter, 123 to 128 with a pattern that all of them passed, and 10 to 19 with a filter that none of them passed.
- Asked of 20,000 messages in 2 channels, a pattern took 170 ms in all, `is:sub` 149 and `has:link` 155. No turn was over 14 ms, and a word alone took 1.4.
- Tests: the language as Chatterino has it, slow patterns, filters that are broken or gone, two filters at once, whispers among the messages of a filtered chat, ignoring before filtering, one user's filters kept from another.

Not covered: a real account; two real devices at once; what real Twitch, Kick and YouTube messages say of subs, rewards and shared chats, beyond examples in tests; filters that others made for Chatterino, beyond those in its help; Linux and Windows.

## Mentions, live channels, AutoMod, and tabs and splits as in Chatterino: passed, against made-up platforms

Run on 24 December 2026 on an M3 Pro with `tools/try`, mostly at 1000x720 in Dark, with some pictures in Light and at 340x400. No window was opened.

- *Mentions* had what named the user in every channel, with the channel's name before it. A message that came while the app was closed was there when it started, and lit the tab until it was looked at. A whisper that named the user was there too, and one that didn't wasn't. A filter on it showed only what a mod had said, and *Show everything* the rest.
- *Live* listed who streams, also somebody the user follows but hasn't added. *AutoMod* had what was held in all channels.
- Splits were dragged beside, above and below one other split, along a whole edge, to another tab, and to the room beside the tabs, each with a tint where they would go. Dropped in the middle of another they changed places. A line between splits in a split could be dragged. Tabs were dragged with the tabs at the top, left, right and bottom.
- A tab got a name with a double-click, and one without a name goes by its channels. Escape and a click elsewhere left it as it was. Tabs were copied, and set to light up for highlights only.
- ⌘W and then ⇧⌘T put a split back where it was with its size, also one of a channel that nobody else had, with its history. ⌘L put another channel in a split. ⇧⌘Enter showed one split alone, and all again. ⌥⌘ and the arrows went from split to split.
- The import from a made-up Chatterino brought names of tabs, a tab that stays dark, a row in a column, and splits with mentions, whispers, live channels and AutoMod, with a filter on the mentions. It left out the split that follows the browser, and said so.
- With 100 messages a second, 41 channels and 150 highlights, the app used 148 and 151 million instructions a second, and 143 and 145 before this; with 3 channels and no highlights 117 to 118, and 116 before. The server used as much as before, 150 to 154 million. With *Mentions* beside a chat the app used 136 to 139.
- Looking for mentions through 50,000 stored messages took 26 ms without highlights, 45 with 10 and 299 with 150, in turns with chat between them.
- Tests: tabs stored by older versions, splits in splits, channels that go while they are shown or closed, what is ignored, messages from before joining, filters on splits that move, and two devices.

Not covered: real accounts, so real lists of whom somebody follows and what AutoMod really holds; two real devices at once; 40 busy channels; a real person's Chatterino files; Linux and Windows. A mention that is one only because an ignored phrase was replaced, or because a plugin highlighted it, is found as it comes but not in what was said while the app was closed.

## Everything from Chatterino together, and updating from 0.1.0: passed, against made-up platforms

Run on 24 December 2026 on an M3 Pro with `tools/try`, at 1000x720 in Dark. No window was opened.

- The built-in server of 0.1.0 was reading a chat with its app closed. The app of 0.2.0, put in the old one's place, stopped it and started its own. The channel, its messages and the login to the server were there, and one second of chat was missed.
- A database of a 0.1.0 server kept its messages. A rule there that hid messages became an ignored phrase, and the other rule stayed a highlight.
- An import from a made-up Chatterino, whispers, *Mentions*, *Live*, *AutoMod*, nicknames, replaced phrases, filters and splits in splits worked in one app at the same time.
- With 159 highlights, judging 20,000 unread messages again after a change took 695 ms at once. Now it is done 5 ms at a time, and tabs keep their light until it is.

Not covered: updating on Linux and Windows with chat coming in; real accounts.

## Between and beside the messages: passed, against a made-up Twitch and Kick

Run on 24 December 2026 on an M3 Pro with `tools/try`, at 1000x720 and 340x400, in Dark and Light. No window was opened. `twitch '/try/mod?what=timeout&who=ada'` has a moderator act and `twitch '/shared?from=other&text=hi'` writes in a shared chat.

- Two timeouts of one person at once were one line, "Ada was timed out for 10 minutes by Bertil, 2 times: spam". A ban, a cleared chat and a deleted message had their lines too, also when Twitch told who did it before the chat did. The messages faded as before.
- The server was stopped and started again: the lines were there as before, with who and why. The app was started again after that: a line showed where reading had stopped, and stayed there in the narrow window. Turned off in Settings, the lines were gone at once.
- First messages, bits, a highlighted message, a reward, an announcement, a sub, and Kick's raid, reward, gifted subs and Kicks each said what they were, in the colour of their highlight where there is one. A reward had its name in the user's own channel and on Kick, and was "Redeemed a reward" elsewhere.
- In a merged split of two channels that share a chat, a message from one of them was there once, from its own channel. One from a third channel was there once and said "From zork".
- The window was hidden while messages came: a line showed where they began. The scrollbar had marks for highlights, mentions and that line.
- Finding the marks among 10,000 messages took 18 µs in a release build, with the limit of messages in the app raised for that. It is done only while the scrollbar shows and after messages changed.
- With 39 channels, 150 highlights and 100 messages a second, the app used 121 million instructions a second and the server 67, the same as before this. Scrolling took 258, and 258 before. With nearly every message highlighted it took 462, and 452 before.
- A database of 0.2.0 with 8,808 messages was opened by the new server, and none was lost.
- Tests: the same act told twice or over two connections, who and why kept from those who don't moderate there, lines from messages fetched from before, names of rewards and channels that come late, a merged split whose messages come in either order, the reading line while one reads, and what Chatterino had turned off.

Not covered: real accounts, so whether Twitch's `channel.moderate` says it as in its documentation, and whether it names deleted messages of a shared chat by the same id as the chat does; a real shared chat in a merged split; a watch streak, a message effect and a gigantified emote in a picture; two real devices at once; YouTube in a picture; Linux and Windows.

## What is on, going live and streamer mode: passed, partly against the real platforms

Run on 24 December 2026 on an M3 Pro. The app was driven by a script with `tools/try`, mostly at 1000x720 in Dark, with some pictures in Light, at 340x400 and with the tabs at the left. No window was opened.

- Without a login or a registered app, the server read what is on from the real platforms: 8 Twitch channels, two of them live, `@LofiGirl` on YouTube, and 6 Kick channels, three of them live. Titles, games, viewers and starts came within 3 seconds. After 85 seconds with 13 channels it used 42 MB, and 0.46 seconds of processor time in all.
- A stream that began on the made-up Twitch gave one notification with its title and game, and a line in the chat. Going off and on again within seconds gave neither. The end gave a line. With streamer mode on, the next stream gave only the line.
- Titles showed as much as fitted, and a card under the pointer the rest. The red dot was on tabs, in titles and in a merged split. *Show only live tabs* left the live channel and *Whispers*.
- `/settitle` and `/setgame` changed the made-up Twitch's channel, and `/uptime` answered.
- Streamer mode covered accounts, devices, whispers and what AutoMod holds, and its sign stood beside the gear with the tabs at the top, at the left and hidden.
- The code that looks for OBS found a program of that name on macOS and on Linux, and compiled for Windows. One look takes 0.6 ms on the Mac, every 20 seconds.
- The import from a made-up Chatterino brought a channel to tell about, what a title says, and streamer mode's setting.
- With 100 messages a second, 41 channels and 159 highlights, the app used 333 million instructions a second and 322 before this. With 41 live channels it used 336, and 325 before. The server used 41 to 45 million, and 42 to 44 before. Here the server asked every 3 seconds, which is normally a minute.

Not covered: `/settitle` and `/setgame` with a real Twitch or Kick account; Kick's official API for what is on, which is used with a registered app; a real notification; real OBS or another real program for streaming; a real person's Chatterino files; the app on Linux and Windows. A YouTube stream with its chat turned off counts as not live, because the server only follows streams with a chat.


## Threads, and cards for emotes, badges and links: passed, against made-up platforms

Run on 24 December 2026 on an M3 Pro with `tools/try`, mostly at 1000x720 in Dark, with some pictures in Light and at 340x400. No window was opened, and the pretend web got all requests for pages.

- A click on a quoted line showed the conversation from its first message, which was 40 messages up. *Show thread* and *Show in chat* were in the menus. An answer written there went to the first message, `/reply bertil …` to Bertil's last one. After answering, new answers in that thread were highlighted and in *Mentions*, and a click on the quote there opened the thread over its chat.
- The thread stood still for two seconds while the pointer was on it, and then went on to the newest answer, as the chat does.
- After *Hide messages from Freja*, the thread had 6 messages left of 25, none of them Freja's.
- Threads of Twitch and of Kick opened in one merged split.
- Resting on an emote, two stacked emotes and badges showed the card with a larger picture, the name and where it is from, and for the 7TV emote who made it. A moderator's buttons on a message go before the card.
- With link previews off, as they are from the start, resting on links asked the web for nothing. Turned on, a short link showed the title, the picture and the address of the page it led to, and a YouTube link its title and channel. Each page was fetched once, with `coven` as its User-Agent. A link that led to 127.0.0.1 and one that led round in circles were refused, and the card said why.
- 50 messages a second in two splits, against commit 6d6b114 at the same time, three times 10 seconds: the app used 156 to 158 million instructions a second, and 155 to 158 before. The server used 34 to 36, and 33 to 35 before.
- In a database of 500,000 messages with 50,000 answers from before there were threads, listing them took under 50 seconds with 13% of a core, once. While it did, the thread view said that older answers were still being looked for. After that a thread of 100 answers took 3 to 8 ms.
- Tests: threads stored by older versions, hidden and ignored messages in a thread, following, `/reply`, what a page's title and picture are, addresses in the home network, and settings from Chatterino.

Not covered: a real account; threads and who made an emote on the real platforms; a short link that leads to a name with an address in the home network, whose parts are only tested apart; the addresses of the larger pictures of 7TV badges, moving FrankerFaceZ emotes and YouTube emotes, which weren't asked of the real sites; Linux and Windows. A page at the server's own public address isn't recognised when the server only knows itself as localhost. *Show thread* and *Show in chat* were seen in the menus but only pressed in tests.


## Keys of one's own, the switcher, and how chat behaves: passed on a Mac, against made-up platforms

Run on 24 December 2026 on an M3 Pro with `tools/try`, at 1000x720 in Dark, with some pictures in Light and at 340x400. No window was opened.

- F5 was given to closing a tab in Settings, and closed one. ⌘T, asked for something else, said what it does now and offered to change. The key and the settings were there after the app was started again.
- ⌘K with a part of a name went to a split in another tab, and with a new name added that channel. From a half-written message, that stayed in its box, and Escape put the cursor back. Before a fix the switcher got no keys when there was a message box.
- Seconds, emotes at 1.5, plain @names and three lines at most came from a theme. A long message said "Show 12 more lines", and a click opened it.
- A message that repeated another was dimmed, then hidden. Emotes of 7TV and BTTV became words while FFZ's stayed. Emotes stood still when told to, and while the app was in the back.
- *Copy with name and time* gave `[19:13:52] Bertil: hello @ada there`.
- The import from a made-up Chatterino brought two keys, one of them for a command, which it sent, and the looks. It named what stayed behind. The line about logging in was gone once an account was logged in. No made-up token was found outside Chatterino's own file.
- With 100 messages a second the app used 118 to 119 million instructions a second, as commit 6d6b114 did. With 41 channels, 159 highlights and 200 messages a second it was 483 to 484, and 476 to 483 before. In a lighter moment of that, repeats shown took 339, dimmed 366, dimmed from anybody 383 and hidden 341, each measured once for 8 seconds.
- Tests: every standard key on the three systems, keys that are taken or the system's, text from AltGr, dead keys and input methods as the window gets it, keys as Chatterino writes them, repeats, settings and themes from before.

Not covered: a real keyboard with AltGr or dead keys, and a real input method; whether the window really stays above others, on any system; a real person's Chatterino files; a real account; Linux and Windows.


## User card, notes, emote changes, personal emotes and more badges: passed, against made-up services

Run on 24 December 2026 on an M3 Pro with `tools/try`, mostly at 1000x720 in Dark, the card also in Light and at 340x400. No window was opened. `seven.mjs` now also plays BetterTTV's socket, and changes emotes when asked.

- The card on Twitch and Kick showed the picture, when the account was made, its followers, since when it follows, badges and months. On YouTube without a login it had only what the chat told. In a merged split it kept a Twitch and a YouTube chatter with the same name apart. In the small window its lower half scrolls to the note.
- In the streamer's own channel *Make mod* asked once more and then reached Twitch, and *Copy name* copied. The button says *Make mod* until that person writes again, because Coven only knows it from their badges.
- A note was kept on Enter and on closing the card, and stood after what they wrote, on Twitch and Kick. The import from a made-up Chatterino brought 3 notes and which badges are shown.
- Emotes added, removed and renamed on 7TV, another set chosen there, and one added on BetterTTV: each gave a line about 2 seconds later, and the new emotes worked. This found that the server asked BetterTTV for channels before the connection was open, so that it always closed it.
- A chatter's personal emote became a picture in their messages and stayed a word in another's. The user's own were in the picker under *Yours* and in the list while writing.
- Badges of FrankerFaceZ, BetterTTV, BetterTTV Pro and Chatterino, and a channel's own moderator badge, stood where they should. A kind turned off went at once. One that moves on 7TV moved, and stood still when that was turned off.
- The server's readers understood everything the real 7TV and BetterTTV sent about busy public channels in 40 minutes: 29 changes of emotes, 34 sets of personal emotes, 118 people who have some, and 57 Pro badges.

With 41 channels, against commit 6d6b114, both at the same time. "Busy" is 100 messages a second:

| | Before | After |
|---|---|---|
| Server's connections without an app, with 40 channels | 2 | 3 |
| Server, quiet, million instructions a second | 18 | 19 |
| Server, busy, million instructions a second | 66 | 67 |
| Server, busy, share of a core | 1.6% | 1.8% |
| Server, memory | 44 MB | 45 MB |
| App, busy, million instructions a second | 1522 | 1544 |

A moving 7TV badge in a quiet chat took the app from 1.0 to 1.5% of a core.

Not covered: real accounts, so real follow dates and making somebody a real moderator or VIP; the YouTube card with a login, which only tests have tried; a rename or another set on the real 7TV, and any change of emotes on the real BetterTTV, none of which came in the 40 minutes; the size of real moving badges, which can have some 280 frames; two real devices with the same notes; Linux and Windows.


## Mod buttons, pinned messages, more commands and suspicious users: passed, against made-up platforms

Run on 24 December 2026 on an M3 Pro with `tools/try`, at 1000x720 and 340x400, in Dark and Light. No window was opened. The pretend Twitch now has pins, suspicious users, clips and the number of chatters, and the pretend Kick has pins. `tools.mjs` and `kick_chat.mjs` say how to use them.

- Buttons with words, signs, a command with `{message}`, and something to say did what they should to the message under the pointer. A change from another client showed at once, and all were there after the server and the app were started again. With seven buttons in a narrow split, they covered the message; now those that take too much room go to its menu.
- A button with `/pin {msg.id}` took the number for a length. Now it pins that message.
- A pin that another moderator made on Twitch showed within a minute, and one made in Coven, or on Kick, at once or two seconds after the pointer left the chat still. It was opened, closed, pinned with a length and taken down. After a restart Kick's pin was there from its website.
- `/cancelpoll` and `/completeprediction` asked first. `/lockprediction`, `/clip` with and without a stream, `/banid`, `/copy`, `/restrict` and `/openurl` worked, and `/openurl` refused `javascript:`.
- Messages from a watched chatter were marked. Those of a restricted one showed below the chat and in *AutoMod*, with *Put away* only. The user card said why Twitch finds somebody suspicious.
- With a login from before all this, chat, `/timeout` and pins worked. `/clip` and `/monitor` said to log in again, and Settings said what a new login adds.
- The import from a made-up Chatterino brought three buttons, six timeout lengths and a command for the menu, and named what stayed behind: a picture, and a button with a command Coven doesn't have.
- A database of 0.2.0 kept its login, messages and commands, and its user got the buttons everybody starts with.
- With 40 channels, 150 highlights and about 80 messages a second, the app used 261 to 264 million instructions a second, and 262 to 263 in 0.2.0. The server used 49 to 66, and 48 to 66 before.
- Tests: Kick's pins as recorded from public chats, with names changed; Twitch's as in its documentation.

Not covered: a real account, so what Twitch really answers about pins, suspicious users and clips, and whether a restricted chatter's message comes as its documentation says; two real devices at once; Linux and Windows.

## Everything since 0.2.0 together: passed, against made-up platforms

Run on 24 December 2026 on an M3 Pro with `tools/try`, after the parts above were merged. No window was opened.

- With a pinned message, an open thread, a restricted and a watched chatter and three splits, nothing lay over anything else, and the buttons came up on the message under the pointer, in the thread too. Looked at in Dark and Light, 1000x720 and 340x400.
- Streamer mode took away the words *Watched* and *Restricted* and covered the held messages.
- After writing in a chat, the server told the pretend 7TV which chat that was, once. With *You on 7TV* off it told nothing.
- A database of 0.2.0, with a login, went through all the new migrations. The user was still logged in, and the messages were there.
- With 20 channels and 50 messages a second, release builds, one run of 20 s each:

| | 0.2.0 | now |
|---|---|---|
| Server, memory (resident) | 50 MB | 55 MB |
| Server, of a core | 3.4% | 3.6% |
| App, memory (resident) | 70 MB | 72 MB |
| App, of a core | 9.3% | 10.7% |

Not covered: real accounts, and what 7TV does with being told.

## `/spam` and `/pyramid`: passed, against a made-up Twitch

Run on 25 December 2026 with `tools/try`. No window was opened.

- `/pyramid 3 Kappa` sent its five lines in order. `/spam 20 hello there` in a chat where the user is no moderator sent one about every two seconds, every other one with the character nobody sees. Esc stopped it after 5, and nothing came later.
- When Twitch refused one, no more were sent, the box said why and stayed empty.
- `/spam 30 x` stayed in the box and said how many are allowed.
- Tests: the pace, and the stops for a message of the user's own, a lost server, a deleted message, a timeout, slow mode and a computer that slept.

Not covered: the real Twitch and Kick. The made-up Twitch refuses a repeated message from moderators too, which Twitch is said not to do.

## Translation by the server, with LibreTranslate: passed in the scripted app on a Mac

Run on 25 December 2026 on an M3 Pro with `tools/try`, mostly at 1000x720 in Dark, with macOS's own translation turned off as on an older Mac. No window was opened. `translator.mjs` is a pretend LibreTranslate; the real one was v1.11.0 in Docker with English and Spanish.

- With the real one, Spanish got an English translation under it. `@Pepe_Luis99` stayed as it was, a link was left out, and English, `gg wp` and German, which wasn't loaded, got nothing. Looked at in Light.
- With the pretend one: *Translate* on Twitch, on Kick and in a merged split, also at 340x400; *Translate* and *Hide the translation* in the menu; another language, which did everything on the screen again. It was only sent what was on the screen.
- With the translator down, refusing, or taking longer than 15 seconds, messages stayed as they were. Asked for by hand while it was down, the app said that it doesn't answer. It came back by itself. Messages that came meanwhile are not translated afterwards, unless asked for.
- 10 new messages a second gave exactly 60 translations, and then none until the minute was over.
- With macOS's own translation on, the pretend translator was sent nothing.
- Settings without a translator say who can turn it on. With *Use this computer*, a wrong address was refused, a right one worked at once, and it and the language were there after a restart.
- No chat text was in the logs of the server, the app or LibreTranslate, and the pretend one's key was in no log.
- The service in `compose.yaml` starts only with its profile, answers, and has no port outside Docker.
- Tests: turns, limits, rests, what is remembered, that only stored messages of the user's own chats are sent, and that whispers and messages changed by the user's ignores are not.

| | |
|---|---|
| Server at 10 messages a second, translation off, then on | 1.2% and 2.8% of a core, 35 and 36 MB |
| App, the same | 3.8% and 6.7% of a core, 43 and 45 MB |
| LibreTranslate, two languages, one worker | 106 MB before the first message, at most 663 MB |
| LibreTranslate as it comes, four workers | 1.4 GB after a few messages |
| Its disk | 0.84 GB, and 0.41 GB for the languages |
| One message, Spanish to English | 0.23 to 0.28 s, up to 2.5 s when it starts a worker again |

These are one run of 22 seconds each, with the pretend translator for Coven's own numbers.

Not covered: the app on real Linux and Windows, where only the few lines of C that find the computer's language were compiled, and on Linux run; a Mac that really has an older macOS; a real LibreTranslate with a key, with other languages, or on a slow computer; YouTube; two real devices or many users at once; Coven and LibreTranslate together in Docker.

## Coven for Android: works on an emulator and a Pixel 11 Pro XL

Run on 25 December 2026 on Google's emulator without a window, with Android 16, four cores and an M3 Pro's graphics, against `tools/try`. [phone/README.md](../phone/README.md) says how to build and measure it.

- Signed in with a device link over plain http, and stayed signed in after a restart. With a server that no longer knew it, it asked for a link again.
- Showed coloured and painted names, badges, replies, still and moving emotes, emoji, links, an announcement, a timeout with its messages dimmed, and a mention.
- Changed channel by swiping and from the list. Scrolled back to the first message of a chat of about 170.
- Wrote with the system's keyboard, with its suggestions, and sent with its key and with *Send*. `/announce` and `/timeout` worked too. The box and the chat moved up with the keyboard.
- Came back without a gap after 4 and 18 seconds in the background, after changing network, after 22 seconds in flight mode, and after Android had stopped the app. What was being written was still there. It turned to landscape and back.
- Followed the phone between dark and light, and grew with 1.5 times larger text.
- Over https it got through to two sites with a good certificate, and refused one that had expired, one for another host, a self-signed one and one from an unknown issuer.

| One minute each, two moving emotes in every message | 10 messages a second | 50 messages a second |
|---|---|---|
| Cold start until the first chat is on the screen, three times | 0.78 to 0.79 s | 0.78 to 0.79 s |
| Frames a second, following the chat | 21 | 19 |
| Frames a second, scrolling | 60 | 58 |
| Late frames while scrolling (more than 25 ms) | 1 of 1,825 | 42 of 1,778 |
| Longest gap while scrolling | 36 ms | 114 ms |
| CPU, following and scrolling | 7% and 13% of a core | 10% and 16% of a core |
| Memory after a minute (PSS) | 112 MB | 169 MB |

Half of each minute was spent following and half scrolling. Following needs no more frames than the emotes have. In a separate run of five minutes at 50 a second, following, memory stayed between 150 and 158 MB after the first minute. The package is 5.1 MB. An emulator says little about the speed, the memory for pictures or the battery of a phone.

What didn't work:

- Text with Japanese followed by Latin letters is cut with "…" although there is room.
- On Android 9 the app started but the screen stayed black: that emulator image has no working Vulkan. So whether it runs on Android 9 is not known, and a phone without Vulkan would show the same without a word.
- The channel's name and *Send* don't grow with larger text.

Not covered: a phone slower than the Pixel below, any version between 9 and 16, a real Coven server over https, typing a link by hand, hours in the background, Kick and YouTube chats, merged chats, other keyboards, and TalkBack, which can't read anything Blood draws.

The same package on a Pixel 11 Pro XL with Android 17, plugged in, its screen at up to 120 Hz, with the pretend services over the USB cable, 25 seconds following and 25 scrolling:

| Two moving emotes in every message | 10 messages a second | 50 messages a second |
|---|---|---|
| Cold start until the first chat is on the screen, three times | 0.29 to 0.37 s | 0.31 to 0.33 s |
| Frames a second, scrolling | 109 | 106 |
| Late frames while scrolling (more than 25 ms) | 2 of 2,727 | 2 of 2,632 |
| CPU, following and scrolling | 26% and 87% of a core | 34% and 86% of a core |
| Memory at the end (PSS) | 278 MB | 335 MB |

Of the 335 MB, 176 are graphics memory, which the emulator didn't count. The battery was 26.6 °C before and 26.9 °C after. Not covered there: writing, coming back from the background, mobile data, an hour of use, and what it takes from the battery.

Later the same day the owner used it on the Pixel with their own server and chats, over USB. Writing with emotes and æøå, scrolling a busy channel, locking and switching apps were fine. Swiping between channels didn't work, and messages and names did nothing. Then, on the emulator against `tools/try`:

- The direction of a swipe was decided by its first bit, and a thumb moves in a curve. Now it is decided later and can be changed. Curved swipes both ways, turning back, and scrolling at a slant did what they should, as do four tests of `finger.blood`.
- A long press opened the menu on a message and on a link. Answering, mentioning, copying, opening a link, deleting, banning and a timeout worked, the last two only at the second press.
- The user card opened, scrolled, and showed the timeout it gave.
- Not tried: any of it on Kick, and any moderating on the Pixel.

## Notifications on Android: work on an emulator

Run on 25 December 2026 on Google's emulator without a window, with Android 16 and an M3 Pro, against `tools/try`. [android.md](android.md#how-notifications-work) says how they work.

- The switch asked for Android's permission. With the switch off there was no process in the background. After *Don't allow*, and after the permission was taken back later, the page said that none come and offered Android's settings, and nothing ran. Allowed again, it went on once the app was opened. Turning the switch off took all notifications away and ended the process and its alarm.
- With the app off screen a mention showed, and reading it on another device took it away. Of five in a row in each of two channels, each channel had one notification that said "and 4 more before it". Tapping one opened that chat. With the app on screen nothing was shown.
- An answer from the notification reached the pretend Twitch as a reply to that message, and the notification went. One that Twitch refused gave "Not sent" with Twitch's reason, and the mention stayed. One sent while the server was away gave "Not sent" after 20 seconds.
- A whisper, a message AutoMod held, with a highlight for those that notifies, a highlighted word, a mention in the user's own channel and a chosen channel going live each showed within 3 seconds.
- It went on after the app was swiped away and after an update. When its process was killed, Android started it again within 8 seconds, and a mention from in between was shown. After a restart of the phone it began 2 seconds after Android was up, without the app being opened, and showed a mention from before that.
- In flight mode the lasting notification said that there is no network. A mention from that time was shown 3 seconds after flight mode ended.
- In Doze, forced, unplugged and with the screen off, a mention showed after 1 second, reading elsewhere took it away, and killing the process cost 2 seconds. The phone stayed in Doze and nothing kept it awake.
- Also in Doze, the network dropped everything on the connection without a word. Android's alarm rang 15 minutes after the last message, the server didn't answer in 20 seconds, and the phone dialled again. The mention from the silence showed 4 seconds later, 10 minutes after it was said. The phone was still in Doze.
- The server was away for 3 minutes. The phone tries again after 2, 10 and 60 seconds, then after 5 minutes and then every 15, so it was back 3 minutes after the server was. In the 2.5 minutes that were measured this took 10 ms of processor time.
- Coven's Caddy file was checked with Caddy 2.11.1 to 2.11.3, and chat came through 2.11.3 with it. 2.10.2 refuses it.

Ten minutes with the screen off, in two channels with 12,367 messages between them, 20 a second, one of which was a mention:

| | Resting | Following the chat |
|---|---|---|
| Received | 330 bytes in one packet | about 7.5 MB |
| Processor time | less than 10 ms | about 30 s |
| Memory (PSS) | 24 MB | 141 MB |

What following receives was counted for one minute by a script that follows both channels, 753 KB. Processor time is five times that of two minutes with the app on screen, 6 seconds, and the memory is from then. With new emotes in every message the app received 2.7 MB a minute there. The server used 1.1% of one of the M3 Pro's cores in that chat, with one phone that rested and one app that followed it.

Not covered: a real phone, whose processor really sleeps, which the emulator's never does, so nothing here says what it takes from a battery; phones whose makers stop apps in the background; mobile networks, and how soon they forget a silent connection; Doze that comes by itself and lasts for hours; the way through Caddy with TLS on a phone; Android 9 to 15; Kick and YouTube.

## The split that follows the browser: passed, in a real Chrome and against made-up platforms

Run on 25 December 2026 on an M3 Pro with `tools/try`. No window was opened, and nobody's browser was touched.

- Chrome for Testing 128, without a window and with a new profile, had the extension from `extension/`, and every address led to a pretend site (`tools/chrome_test.mjs`). Chrome started Coven's program, and what that kept followed the tab in front on all three sites: new tabs, going back to another one, and pages that change their own address. A page that is no channel, another site and a YouTube video that is over changed nothing. After 35 quiet seconds it was still the same program, and it ended with Chrome.
- A pretend browser told the program too much, half a message, two at once, wrong names and what isn't JSON (`tools/host_test.mjs`). Only a checked channel was kept, in a file that only the user can read. It was also started as Firefox does it, and by two browsers at once.
- On YouTube's real site, a page's own description of its video said live or over, also after going from one video to another without loading the page.
- In the app, *Watching* went from a channel on Twitch to ones on Kick and YouTube, a few seconds after each change. A message written there reached the pretend Twitch. A channel with a split in the same tab wasn't shown twice, and the split said so.
- The database had one visited channel at a time. *Keep this channel* gave it a tab, with what had been said. Closing the split ended the visit. A little over ten minutes after a visit, its 5 messages and the channel's name were gone.
- *Connect* in Settings wrote the file for a browser in a made-up home folder. The page said when the extension was connected.
- Chatterino's *watching* split was imported as this one, and still followed after the app started again.
- Looked at in Dark, and the split and the settings page in Light, at 1000x720 and 340x400. Three things were mended: the word *watching* pushed out the channel's name in a narrow title, the names of five special splits didn't fit in a row, and the menu offered to tell when a visited channel goes live.
- Beside the version before it, with three channels and no such split, the app used 68.7 and 85.4 million instructions a second, and 67.8 and 84.6 before. The server used 4.1 and 4.0, and 4.0 before.

Not covered: Firefox itself; Edge, Brave, Vivaldi, Opera and Arc; a Chrome that isn't for testing; the extension on the real Twitch, Kick and YouTube; Windows, where the program is found through the registry, and Linux; the Windows installer; the stores.

## Windows of their own: passed in pictures on a Mac, and with real windows on Linux

Run on 25 December 2026 on an M3 Pro with `tools/try`, at 1000x720, 420x500, 329x720 and 340x400, mostly in Dark and in part in Light. No window was opened on the Mac: `tools/try/window.m` stands in for what the system says about them. The unchanged app ran in a Debian 13 container on arm64, with Xvfb and openbox, and with sway and labwc without a screen. The Twitch and Kick were the made-up ones.

- A tab and a split got a window with ⌘N and by dragging. Dragged from one window to another, a split landed where the coloured area was. The last tab closed took its window along, and closing the window gave its tabs back at their places, with a line that says so.
- In the second window worked: the message box and suggestions, menus, the user card, finding, the emote picker, the switcher, also to a tab in the other window, adding a channel, the cards that hovering shows, dragging the line between two splits, and the text size, which changed in both. Settings opened in the main one.
- After quitting and starting again, the windows had their tabs, sizes and places, and the main one was in front. With their screen gone the system chose the place. While the server was away both windows said so and nothing could be moved, and both went on when it was back. Signing out closed the second window.
- Notifications came for chats in a window that was covered, minimised or behind another app, and not for one beside the window in front.
- Chatterino's `popup` window came over as a window of its size, once.
- On X11 a made-up pointer dragged splits between real windows and out onto the desktop, and places were the same to the pixel after a restart. Hovering a badge in the second window showed its card, which went when the pointer left. On sway keys went to the window in front, and both came back with their sizes. Where Wayland's desktop draws no title bar, which was made up by a changed line in the app, maximising, restoring and closing the second window left the first alone.
- `tools/try/native.m` passed: two windows on the Mac are told apart, and one isn't put on a screen that is gone. The three files for Windows compiled with mingw without a warning. The tests passed on the Mac and in the container.

What it costs in the test build, with waits as long as in the real one (`set slow`), over 4 seconds each, in million instructions a second. A name with moving colours was in the chats.

| | One window | Two, both seen | The second covered | The second minimised |
|---|---|---|---|---|
| Nothing happens, nothing moves | 17 | 24 | 18 | 15 |
| Names move | 28 | 62 | 19 | 16 |

On X11, drawn in software with messages coming in, two windows took 22% of a core, with one minimised 18%, and with both 0.5%.

Not covered: a real window on a Mac, and so its places on several screens, full screen, Spaces, dragging between windows there, see-through and staying on top; the app on Windows, beyond compiling; dragging on Wayland; several screens with different scales; how long the graphics card works.

## Dragging tabs on a Mac: passed in pictures, and in a real window by who made it

Run on 25 December 2026, after pull request #1 by pjeweb, who tried it in a real window on a Mac with Apple silicon, tabs at the top and at the left. That was before there were windows of their own. With those it was only tried in `tools/try`:

- An empty spot of the bar asked to move its own window, in the main one and in a second. A double click asked to zoom it. Dragging a tab moved the tab and not the window.
- Right after the window was moved, a tab that changed places was drawn in the old one until something else changed. It is drawn at once now, with a test.
- `tools/try/native.m` passed: macOS doesn't move either of two windows by itself, and they stay when nobody holds the mouse button.

Not covered: moving a second window by its bar in a real window, tiling, and several screens.

## Coven in Norwegian, the first page of Settings: passed in the scripted app

Run on 25 December 2026 on an M3 Pro with `tools/try`, at 1000x720 and 340x720, in Dark. The Twitch, Kick and YouTube were the made-up ones. This is step 1 of [languages.md](languages.md).

- With the computer set to Norwegian (`set norsk`) the page, the list of pages and the search were in Norwegian, and with it set to English they were in English. *Norsk* chosen by hand changed everything at once, and was still chosen after a restart.
- A second window showed that the server was gone. It changed its language together with the first.
- Seen in Norwegian and in the made-up language: no login, logging in to Twitch with its code, one login, the question about more mod tools, the form for a Google app, the list of pages in a narrow window, and streamer mode's covers. Two things were cut off and got more room: the longest name in the list of pages, which is now 232 points wide instead of 200, and *Log in as …* in a narrow window, which now has a line for itself.
- "mørkt" found the themes and "log out" the accounts, both in the Norwegian app.
- A test draws the page in the made-up language in 32 states, wide and narrow, and fails for any text that isn't in it. Another finds every page by its Norwegian and by its English name.
- `tools/words.py` was given a missing translation, one that nothing uses, one with another `{name}` and a call without a plain text. It told of the first, failed for it only with `--release`, and failed for the others.

What it means for the next steps:

- **A page goes by its English name in the code**, and only what is shown is translated. The same will do for other names that are compared.
- **The search draws every setting twice** when the app isn't in English, once in each language. Nobody measured what that costs.

Not covered: a real window; the computer's own language, which is made up in the scripted app; the app on Linux; Windows, where the new lines that ask for the language weren't even compiled here, so GitHub's check is the first to do that; the pages other than the first, which are in English.

## Folded system lines: passed in the scripted app

Run on 25 December 2026 on an M3 Pro with `tools/try`, after pull request #8 by pjeweb, at 1000x720 and 340x400, in Dark and Light, in English and Norwegian. The Twitch, 7TV and recent-messages.robotty.de were the made-up ones.

- The server was stopped and started again several times. A silent chat had one line for all its gaps, and a chat where people wrote had one for each. Opened, the line says how often and for how long.
- A timeout and a ban stayed lines of their own beside the folded ones.
- In three merged channels each line had the marks of its channels. Three that were gone together were one line.
- With recent-messages.robotty.de there, the lines said *Gap filled* and the messages were in their places. In a chat where nothing was sent the line went away. With it down they said *Gap*, and that messages are missing.
- In a split 110 points wide a long label is cut off with "…".

What it costs, in a release build, in a chat of 2,899 lines and in 5 merged channels with 3,984:

| | One channel | Merged |
|---|---|---|
| Everything laid out | 17 ms | 24 ms |
| A gap line comes | 0.1 ms | 0.7 ms |
| A gap line goes | 0.5 ms | 0.6 ms |
| A page of older messages | not measured | 4.8 ms |

The server takes 0.35 ms to store a gap line that folds an earlier one, and 0.05 ms for a message.

**A chat that was lost before the server restarted keeps its time.** The server stores when it lost each chat, so the line counts from then and not from when the server last ran. A test loses one of two chats, starts the server twice and gets both back: one line says 2 hours and the other 1.

Not covered: a real Twitch and the real recent-messages.robotty.de; a finger on a real phone, where the app was only built; how much memory the server needs with 20 busy channels.

## Activity feeds and Twitch charity: passed in the scripted app, against a made-up Twitch

Run on 25 December 2026 on an M3 Pro with `tools/try`, after pull requests #5, #6 and #7 by pjeweb. The user owned one channel and moderated another.

- A redemption, a donation and the start of a campaign came to the feed of the user's own channel, and a follow to that of the channel they moderate. None of them was in the chat. A donation comes 15 seconds late, because it waits for Twitch to announce the same one in the chat.
- Seen in pictures at 1000x720 and narrow: a feed beside its chat, one of all channels, one in a tab of its own, its menus, and the campaign's banner folded and open. At 420 points with two splits the banner has no room for the amount until the split gets wider.
- Streamer mode hid follows, redemptions and donations that aren't in the chat, and said so. The banner stays, since Twitch shows the campaign to everybody.
- A feed moved to a window of its own got what came in, and was there again after a restart.
- Opening the campaign in a feed beside its chat opened it only in the chat. It opens in both now, with a test.

The database was made up, with 400,000 messages in 21 channels, 192 MB. The server listened after 0.05 seconds, and after up to 1 second the first time a new binary ran. It indexed the old messages in 37 seconds in the background, with about 6% of a core. Answers took 51 ms at most meanwhile. With 20 channels at 5 messages a second each it used 3.5% of a core and 46 MB, and the one before the feeds 3.7% and 48 MB.

Not covered: the real Twitch, and so whether a campaign and its subscriptions behave as documented there; more than 50 moderated channels, beyond a test; a real window; feeds on a phone, beyond building the app and a test.

## Coven in Norwegian, all of Settings: passed in the scripted app

Run on 25 December 2026 on an M3 Pro with `tools/try`, at 1000x720 and 340x720, in Dark. This is the first half of step 2 of [languages.md](languages.md).

- Seen in Norwegian and in the made-up language, wide and narrow: all sixteen pages, the forms for a highlight, an ignored word, a nickname, a filter with its help, a mod button, a command, a key and a plugin, the import from Chatterino before it, the links for a device and an invite, *This computer* with its server running and stopped, a search, and the six parts of the theme editor.
- Rows of buttons that were cut off in a narrow window go to a second line now. So do the choices of the theme editor, and the words at its foot, which were cut off in English too.
- In the made-up language two buttons are still cut off at 340 points: *Cut it out, or put something else* in the form for an ignored word, and *Word* in the one for a mod button. They fit in English and Norwegian. Some long hints in text fields end in "…", as they do in English.
- Every text of Settings in English was compared with the one before the translation, page by page and form by form. Nothing that is shown had changed, but for one line that is given on purpose: the one beside the language, which says what is translated.
- Tests draw the pages, forms, other states and the theme editor in the made-up language, and fail for any text that isn't in it. Another searches for every part by all its words in both languages.
- Typing 60 letters in the search took a median of 4.1 to 4.7 ms from key to picture in Norwegian, and 5.2 to 5.4 ms in English, three times each. The slowest letter took 16.5 ms, in English. Drawing every setting twice is lost in that.

Not covered: a real window; Windows and Linux; the app on a phone, which was only built; opening Coven to the network, whose texts are seen in the tests only.

## Folded gifts, and a choice for them and for Coven's own lines: passed in the scripted app

Run on 25 December 2026 on an M3 Pro with `tools/try`, after pull request #9 by pjeweb, at 1000x720 and narrow, in Dark, in English and Norwegian. The Twitch and 7TV were the made-up ones.

- Somebody gave 12 subs. Each choice under *When somebody gifts many subs* changed the open chat at once: 13 lines, one with no names, one with 5 or 10 names and a line for the rest, and one with all 12.
- Two people gave subs in two merged channels at the same time. Each had a row with their own names, and an activity feed beside it showed the same. *Hide subs and memberships* took them out of the feed.
- With *Fold Coven's own grey lines* off, five lines about emotes and the stream stood with their time and full text, and four of them in a merged chat with the marks of their channels.
- Both choices were found by searching for "gift bomb" and "grey". Nothing is cut off at 340 points in the made-up language.
- **A line of Coven's own after a bomb gave all its gifts a second row.** Only the pictures showed it. It is fixed, and the tests with gifts in random order have such lines more often now.
- The line for news stood above a line of Coven's own when the first unread message was a gift in a row further up. It goes to the next message that was unread, or away.

What it costs, in a release build with 2,400 messages, with 20 gifts from one person in each 300. The middle value is of many runs, before the pull request and with it:

| | One channel | 5 merged |
|---|---|---|
| Everything laid out | 9.5 ms, 9.3 ms | 10.1 ms, 9.9 ms |
| A message comes | 0.01 ms, 0.01 ms | 0.02 ms, 0.02 ms |
| One gift of 100 comes | 0.01 ms, 0.33 ms | 0.01 ms, 0.56 ms |
| 100 gifts come at once | 0.2 ms, 0.6 ms | 0.2 ms, 0.9 ms |
| 100 older messages | 0.5 ms, 0.5 ms | 0.7 ms, 1.5 ms |

What is known to be so:

- **Two bombs at the same time from the same person, of the same tier, can't be told apart.** The names go to the first until it has all of its own. The same goes for two anonymous ones. Every name is there once.
- Gifts that come before the notice about their bomb have a row of their own.
- A nickname shows in the list when it was given to the name in Twitch's notice. For a name in other letters, such as Japanese ones, the notice doesn't have the login, so the name stays.
- The app on a phone has no page for these two choices, as it has none for the others under *Reading*. It shows 5 names and folds.

Not covered: a real Twitch, YouTube or Kick, a real window, and a finger on a real phone. For the phone the app was only built, and a test checks the height of the line.

## Coven in Norwegian, the chat window: passed in the scripted app

Run on 25 December 2026 on an M3 Pro with `tools/try`, at 1000x720, 700x720 and 340x720, in Dark. The Twitch, Kick and server were the made-up ones. With this the second half of step 2 of [languages.md](languages.md) is built.

- Seen in Norwegian and in the made-up language: the first screen, also with a link that leads nowhere, no channels, chats beside each other, the menus of a tab, a title and a message, the user card with its comments and history, held messages, all of the mod tools, a prediction and betting on it, find, mentions, whispers, who is live, activity feeds and their types, a pin, the charity banner, a thread, a translation, the emote picker, suggestions, the quick switcher, adding a channel, renaming a tab, dragging a split, a window of its own, streamer mode, a message that wasn't sent, and a lost server.
- Three splits of 110 points each have room for their words. Held messages have their buttons above the name there, and the mod tools have three tabs on a line. That goes for English too.
- *Kommentarer* was cut off on the user card, and dates in the history and the moderation log took two lines, some of them in English too. All have room now.
- `client/chat_words_tests.blood` draws the mod tools, the menus, the questions, the splits that are no channel, the user card and the first screens in the made-up language, and fails for any text that isn't in it. A test finds the width where *Filter* and *Translate* are still words in English, and sees that they are icons there in a language with longer words.
- The texts drawn can be listed with `texts` in `tools/try`, with the room each has and wants, and `tap TEXT` clicks one. A script went through those lists for English in the made-up language and for texts that were cut off.
- The Mac's menu bar was tried without a window, by a small program around `client/native/desktop_mac.m`. It named the items in Norwegian, followed when *Close* became *Close Window*, and named them in English again.

What it costs, in a release build, in a chat with 2,900 lines at 1000x720. Each figure is the middle one of 40, taken twice:

| | Before, in English | Now, in English | Now, in Norwegian |
|---|---|---|---|
| Everything laid out | 15.2 and 15.3 ms | 15.4 and 15.7 ms | 15.4 and 15.8 ms |
| One frame described | 0.09 ms | 0.09 ms | 0.09 ms |

Not covered: a real window, and so the menu bar and the file dialogs as they look in it; Windows and Linux, whose C code wasn't compiled here; the app on a phone, which was only built; a full chat with many replies and folded lines, which have more of Coven's own words.

## Readers in processes of their own: passed

Run on 26 December 2026 on Linux and macOS. The readers of Twitch, Kick and YouTube, and what fetches earlier messages, are now processes that the server starts and starts again.

- With a mistake put in on purpose, one message on a made-up Twitch ended the server before the change, and no chat came in on any platform. After it only Twitch's reader stopped, and it was back after a second. Kick went on. The made-up recent-messages.robotty.de had the message too, so fetching stopped twice, and the server went on without those messages.
- On the real platforms, with two or three channels on Twitch, one or two on Kick and one on YouTube, chat came in as before. Each reader was killed: the others went on, it came back, and its channels said for how long chat was missing. Kick's, killed three times within 15 seconds, came back after 1, 2 and 4 seconds.
- When the server was killed, its readers were gone within a second. Told to stop, it took 0.2 seconds and left none.
- It worked with one processor, and as the app starts it for *Use this computer*.

What it costs, on Linux in a release build, with 20 made-up channels and 200 messages a second together. Two runs of 40 seconds each:

| | Before | Now |
|---|---|---|
| Server | 8.0 and 5.2% of a core, 43 MB | 4.3 and 4.4% of a core, 40 MB |
| Twitch's reader | | 2.1% of a core, 6 MB |

A platform without channels has no process. The others take about 6 MB each.

What is known to be so:

- A mistake in what the server itself does with a message, such as putting emotes in it or storing it, still ends the server.
- What a reader had heard in the last tenth of a second is lost with it.
- When a message stops the fetching of earlier ones, none of that answer are shown.

Not covered: Windows; a reader that hangs instead of stopping.

## Signing out of the server: passed in the scripted app and on an emulator

Run on 29 December 2026 on an M3 Pro, with `tools/try` at 1000x720 and with "Coven dev" on an emulator with Android 16. The server and Twitch were the made-up ones.

- With the server up, *Sign out* asked first. The server then forgot the device, and the app its sign-in.
- With the server stopped, the app forgot its sign-in alone and said that the server may still list the device. When the server came back, the app stayed signed out.
- An app that started while its server was away had *Use another server* in the empty window, which led to the question.
- A link from `coven-server invite NAME` signed the same app in to the same account again.
- Signing out of the server on this computer stopped it. *Use this computer* brought it back.
- The phone did the first two from *Server* above the list of channels.

Not covered: a real window, a real phone, Windows and Linux.

## Signing in with Twitch or Kick, and the host's own pages: passed, against made-up platforms

Run on 29 December 2026 on an M3 Pro, with `tools/try/try.sh DIR new` at 1000x720, headless Chrome for the pages, and "Coven dev" on an emulator with Android 16. The server, Twitch and Kick were the made-up ones.

- A new server with `host` in its settings said in its log where to go. In an app that knew nothing, the address and *Log in with Twitch* made that account the host.
- *Manage server* opened the host's pages, already signed in. The first try found that the app refused to open them, because they weren't on its list of addresses. Signing in there with Twitch, without the app, worked too.
- With `join = "ask"`, somebody unknown logged in with Kick and was told that the host sees them. The host's page listed them, *Let in* let them in, and the same login then made them a user. A form with a wrong secret word changed nothing.
- A login with Kick to the host's pages worked only in the browser that had begun it, and a form sent from another site was refused.
- After signing out, the app said that the same account leads back.
- The code to scan was read by Apple's reader (`CIDetector`) for links of 1, 35, 38 and 90 letters.
- On the phone, a login was finished while Android had the app frozen in the background, and the app was signed in when it came back. A link for a device opened in Chrome, and *Open in Coven* there led to the question whether to sign in as that user.

Not covered: the real Twitch and Kick, a server over https behind a proxy, a phone's own camera, a real window, a real phone, Windows and Linux.

## Servers for everyone, and leaving people out: passed, against made-up platforms

Run on 29 December 2026 on an M3 Pro, with `tools/try/try.sh DIR new` at 1000x720 and headless Chrome for the pages. The server, Twitch and Kick were the made-up ones.

- Before a new server had a host, its front page and the app let nobody join or ask, whatever `join` said. After the host had signed in, both said who can join.
- The app showed the server's name, its address and a button for the rules. The first try found that the button did nothing for `localhost`, because the app opened only addresses that look public.
- The host wrote a name, rules and a text on privacy at `/admin`, and the front page had them at once. What the environment set was grey there and stayed as it was.
- At `/leave-me-out`, a login with Kick asked for `user:read` only. The form worked from that browser, and one sent from another site was refused.
- The pages were seen at 390 and at 1000 to 1440 points wide. Nothing was cut or wider than the window.
- Tests cover the limits on users and channels, who may search, the second question before chat is erased, who was removed coming back, and that the search index and the answers of others forget who is left out.
- The Android app, built from the same code, signed in on an emulator with Android's own browser. The front page and `/admin` fit the phone.

Not covered: the real Twitch and Kick, how long erasing takes in a large database, Windows and Linux.

## YouTube live chat as it is written: passed

Run on 2 January 2027 on Linux without an account, against real live streams and against `tools/try/youtube.mjs`, which can stream now too. YouTube's website has its chat sent in an answer that goes on for 10 seconds, and then asks for the next. The server does the same, and asks for messages every 10 to 15 seconds, as before, only for a channel where that doesn't work.

The reader from before and the new one, side by side for a minute on @IShowSpeed, @LofiGirl, @LiveNOWFOX, @KaiCenatLive and @SkyNews:

| | Asking | Streaming |
|---|---|---|
| From being written to being passed on, half of the messages within | 6.8 s | 1.5 s |
| 90% of them within | 12.8 s | 1.9 s |
| Most messages at once | 40 | 4 |
| Received | 1.1 MB | 1.1 MB |
| The reader | 0.1% of a core, 18 MB | 0.7% of a core, 19 MB |

- No message that the old one passed on was missing from the new one, and none came twice.
- Leaving all five channels, and coming back to some, ended and opened their connections.
- With the made-up YouTube: the connection cut in the middle of an answer, streaming refused, "too many requests", a web page instead of an answer, and no network for 35 seconds. No message was missing afterwards. After a cut the chat went on at once. After the others it came in batches, and streaming was tried again after a minute.
- A stream that ended showed as offline after 12 seconds.

Kick needed no change. Of 115 messages in 45 seconds from six live channels, the tenth of a second that its reader collects messages for put 3 together with the one before.

Not covered: a real stream ending, more than five streams at once, a Kick chat in which everybody writes at once, macOS and Windows.
