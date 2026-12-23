# Decisions

Settled on 23 December 2026.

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
| No passwords: invite links and device codes | Nothing to leak or guess. A user who loses every device gets a new link. |
| YouTube: private API to read, official API to send and moderate | The default quota allows about 500 messages or 50 bans a day for the whole server. Users can add their own Google app. |
| MIT licence, Blood pinned to 0.0.20 | Moltorino is MIT. Blood changes without backward compatibility. We take ideas from Crypt but no code, because it has no licence. |
| Our own small package for animated WebP, nothing vendored | Blood decodes single WebP frames. Splitting an animation into frames and stacking them is a small job, and it keeps smooth edges that GIF would lose. Reported as [blood#2878](https://github.com/anomalyco/blood/issues/2878). |
| Copy Blood's `pkg/ui` only when step 2 needs more than 256 images | The fix is one constant per platform, but the package is 12 MB and changes daily. Step 1 shows no images. If [blood#2078](https://github.com/anomalyco/blood/issues/2078) isn't fixed by then, copy it from the v0.0.20 tag with a small patch file, and add right-clicks in the same patch. |
| Extensive theming by users | Asked for by the owner. What it covers is still open, see [the spec](spec.md#undecided). |
