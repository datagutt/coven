# Coven

A self-hosted, always-on chat server for Twitch, Kick, YouTube and TikTok, with native clients.
Written in [Blood](https://github.com/anomalyco/blood) 0.0.21. So far the Mac app can read Twitch chat through the server, with history, tabs, splits, emotes and badges.

## Try it on one Mac

```sh
blood build coven_server.main --release -o coven-server
blood build coven.main --release -o coven
COVEN_URL=http://localhost:8080 ./coven-server   # prints an invite link
./coven                                          # paste the link, pick a name
```

The server keeps everything in `coven.db` in the folder you start it from, and up to 1 GB of emotes and badges in `pictures` beside it. The app keeps its sign-in in `~/Library/Application Support/Coven`, or in `$COVEN_HOME` if you set it.

| Keys in the app | |
|---|---|
| ⌘T, ⌘D, ⇧⌘D | Add a channel in a new tab, beside or below |
| ⌘W, ⇧⌘W | Close the split, or the window |
| ⌘1 to ⌘9, ⌃Tab | Go to a tab |
| ⌘B | Show or hide the channel list |
| ⌘+, ⌘−, ⌘0 | Text size |

To host it for other devices, use `compose.yaml`, which puts Caddy in front for HTTPS.

Run the tests with `blood test`.

## Read more

- [What we're building](docs/spec.md)
- [Words we use](docs/glossary.md)
- [Decisions, and why](docs/decisions.md)
- [What the first tests showed](docs/tests.md)
