# Coven

A self-hosted, always-on chat server for Twitch, Kick, YouTube and TikTok, with native clients.
Written in [Blood](https://github.com/anomalyco/blood) 0.0.20. So far the Mac app can read Twitch chat through the server, with history.

## Try it on one Mac

```sh
blood build coven_server.main --release -o coven-server
blood build coven.main --release -o coven
COVEN_URL=http://localhost:8080 ./coven-server   # prints an invite link
./coven                                          # paste the link, pick a name
```

The server keeps everything in `coven.db` in the folder you start it from. The app keeps its sign-in in `~/Library/Application Support/Coven`, or in `$COVEN_HOME` if you set it.

To host it for other devices, use `compose.yaml`, which puts Caddy in front for HTTPS.

Run the tests with `blood test`.

## Read more

- [What we're building](docs/spec.md)
- [Words we use](docs/glossary.md)
- [Decisions, and why](docs/decisions.md)
- [What the first tests showed](docs/tests.md)
