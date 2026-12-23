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
