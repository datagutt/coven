# Coven

A self-hosted, always-on chat server for Twitch, Kick, YouTube and TikTok, with native clients.
Written in [Blood](https://github.com/anomalyco/blood) 0.0.21. So far the Mac app can read Twitch, Kick and YouTube chat through the server, with history, tabs, splits, emotes and badges, and once you log in to Twitch or Kick, send, reply and moderate.

## Try it on one Mac

```sh
blood build coven_server.main --release -o coven-server
blood build coven.main --release -o coven
COVEN_URL=http://localhost:8080 ./coven-server   # prints an invite link
./coven                                          # paste the link, pick a name
```

`tools/bundle.sh` builds the app as `Coven.app`, with an icon. Notifications work only from there. It is for this Mac: giving it to others needs a paid Apple developer account, as the script explains.

The server keeps everything in `coven.db` in the folder you start it from, and up to 1 GB of emotes and badges in `pictures` beside it. The app keeps its sign-in in `~/Library/Application Support/Coven`, or in `$COVEN_HOME` if you set it.

| Keys in the app | |
|---|---|
| ⌘T, ⌘D, ⇧⌘D | Add a channel in a new tab, beside or below |
| ⌘W, ⇧⌘W | Close the split, or the window |
| ⌘1 to ⌘9, ⌃Tab | Go to a tab |
| ⌘F, ⇧⌘F | Search this channel, or all your channels |
| ⌘B | Show or hide the channel list |
| ⌘+, ⌘−, ⌘0 | Text size |
| Enter, Esc | Send; stop answering, close the search, the user card or the mod tools, or go to the newest message |

A search finds whole words, `"a phrase"` and `from:NAME`, newest first. In merged channels it looks through all of them. Click a message to see it in its chat.

## Themes

Settings, *Colours and fonts* changes how Coven looks: colours, fonts, spacing and what a message shows, for everything or for one channel. Your themes are on all your devices. You can send one as text, or share it with the others on your server.

## Kick and YouTube

Add a Kick channel by its link, like `kick.com/NAME`. A name alone means Twitch. Reading needs no account. Under Settings you can have each channel's platform shown as an icon instead of its name.

Add a YouTube channel by its link or `@NAME`. Its chat shows while it streams. Coven can't send to YouTube yet.

Kick has no official way to read chat without one, so the server listens to the public service Kick's own site used. If Kick moves it, the server's log says that Kick has probably changed its chat service. Update Coven, or put the new address in `COVEN_KICK_CHAT` as `CLUSTER/KEY`.

## Sending and moderating

Reading needs no Twitch account. To let people log in, the host registers an app with Twitch once:

1. Open [Twitch's developer console](https://dev.twitch.tv/console/apps/create). The account needs two-factor authentication.
2. Pick any name, `http://localhost` as the OAuth redirect URL (Coven doesn't use it), the category *Chat Bot* and the client type *Confidential*.
3. Make a client secret, then start the server with the client ID and the secret in `COVEN_TWITCH_ID` and `COVEN_TWITCH_SECRET`. With Docker, put both in a file called `.env` beside `compose.yaml`.

For Kick the host registers an app too:

1. Open [Kick's developer settings](https://kick.com/settings/developer) and make an app. The account needs two-factor authentication.
2. Set the redirect URL to your server's address and `/v1/kick/callback`, such as `https://chat.example.com/v1/kick/callback`. It must match `COVEN_URL` exactly. On one Mac use `http://localhost:8080/v1/kick/callback`, not `127.0.0.1`.
3. Let the app read user and channel information, write to chat, and moderate: ban users and delete messages.
4. Start the server with the client ID and the secret in `COVEN_KICK_ID` and `COVEN_KICK_SECRET`, or put them in `.env` too.

Then each person logs in under Settings in the app. The server keeps the login. The app never sees it.

Point at a message for its buttons, right-click it for a menu, or click a name for the user card. The message box also takes `/me`, `/timeout NAME [10m] [REASON]`, `/ban NAME [REASON]`, `/unban NAME` and `/untimeout NAME`. Any other command is refused, never said in chat.

On Kick, a timeout lasts whole minutes, up to 7 days, there is no `/me`, and commands only find people who have written in that chat while Coven kept it. Kick doesn't say where an account is a moderator, so every Kick chat has the buttons, and Kick refuses where it isn't.

Moderators on Twitch have a **Mod** button at the top of a chat for chat modes, Shield Mode, announcements, shoutouts, clearing the chat, unban requests and blocked terms. In your own channel it also has polls, predictions, raids, ad breaks, moderators and VIPs. Twitch's commands for these work too, such as `/slow 30`, `/followers 10m`, `/shield`, `/announce TEXT`, `/warn NAME REASON` and `/raid NAME`. Polls and predictions are written `/poll 2m | Question | yes | no`. Someone who logged in before Coven had these tools has to log in again in Settings.

### More mod tools

Twitch keeps some things to its own apps: comments on a user, a user's past bans, timeouts and warnings, the log of who moderated what, and betting on a prediction. Under your account in Settings, **More mod tools** adds them. For that Coven logs in a second time, as Twitch's own TV app. Twitch doesn't offer this to others. It could act against your account for it, and it can stop working any day.

The rest of Coven doesn't need it, and **Turn off** ends only this login. The server encrypts it with `COVEN_TWITCH_SECRET`, so with a new secret everybody has to log in to it again. To turn all of it off for everybody, the host starts the server with `COVEN_TWITCH_PRIVATE=off`.

## Hosting

To host it for other devices, use `compose.yaml`, which puts Caddy in front for HTTPS.

Run the tests with `blood test`. `tools/try/try.sh` runs the server and the app against a pretend Twitch, Kick and YouTube, without a window, and takes pictures of it.

## Read more

- [What we're building](docs/spec.md)
- [Words we use](docs/glossary.md)
- [Decisions, and why](docs/decisions.md)
- [What the first tests showed](docs/tests.md)
