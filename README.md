<img src="client/icon.svg" width="96" alt="">

# Coven

Twitch, Kick and YouTube chat in one native app for Mac, Linux and Windows, with a small server of your own that never stops reading. Close the laptop, and what you missed is there when you open it again. [coven.im](https://coven.im)

It has tabs, splits and merged channels, emotes and badges, search, themes and translation. Log in, and you can write, reply and moderate too. The app is in English and Norwegian. There is also a smaller [app for Android](phone/README.md), which needs a Coven server that the phone can reach.

**This is an early version.** [Download it](https://github.com/datagutt/coven/releases) for a Mac with Apple silicon, Windows, Linux or Android. Things change without warning, and the Linux, Windows and Android apps are new and haven't been on many computers. Both halves are written in [Blood](https://github.com/anomalyco/blood) 0.0.26, which you only need to build them yourself.

## Use it on your own computer

You need no server, no link and no account for this.

1. Open Coven and press **Use this computer**.
2. Add a channel by its name or link. That's all: you can read.
3. To write, press **Log in** and follow what Twitch shows. On Kick and YouTube you can only read this way.

Coven goes on reading in the background when you close it, so nothing is missing when you come back. It can't while the computer is off or asleep. Under Settings, **This computer**, you can turn that off, stop it altogether, choose how long messages are kept, and let other devices in your home use it too. macOS lists it under Login Items, because it also starts when you log in to the Mac.

The first time, macOS and Windows warn that they don't know who made Coven, because it isn't signed. The [release](https://github.com/datagutt/coven/releases) says what to press.

### Moving to a server that is always on

Everything Coven keeps for you moves along: channels, messages, themes and logins.

1. In Coven, open Settings, **This computer**, and press **Stop**. Don't start it there again afterwards, or Twitch ends your login.
2. Copy `coven.db`, and `coven.db-wal` if it is there, from `~/Library/Application Support/Coven/server` (on Linux `~/.local/share/coven/server`, on Windows `%LOCALAPPDATA%\Coven\server`) to where the new server keeps its database. Take both, because the newest is in the second one. They have your logins in them, so don't send them to anybody. With Docker, put them in the folder of `compose.yaml` on the new server and run this there, before you start it for the first time:

   ```sh
   docker compose create coven
   docker compose cp coven.db coven:/data/
   docker compose cp coven.db-wal coven:/data/
   docker compose run --rm --no-deps --user root --entrypoint chown coven -R coven /data
   ```

3. Put `id = "g701dutqpfzcz6zgwutqsdlvzxs36h"` under `[twitch]` in the new server's `coven.toml`, without a secret. That is Coven's own Twitch app, which your login was made with. With another app you only have to log in again.
4. Start the new server.
5. In Coven, press *Sign out* under Settings, *Accounts*. Then type the new server's address and log in with the Twitch or Kick account you already used in Coven. It opens what you had. If two users of the server had used the same account, it opens nobody's Coven until one of them presses *Also use for signing in* under Settings, *Devices*.

If you never logged in to Twitch or Kick in Coven, run `coven-server invite NAME` on the new server (with Docker `docker compose exec coven coven-server invite NAME`), with the name that Settings, *Devices*, shows. It prints a link to paste instead.

## Run a server and the app yourself, on one Mac

```sh
git clone https://github.com/datagutt/coven && cd coven
blood build coven_server.main --release -o coven-server
blood build coven.main --release -o coven
COVEN_URL=http://localhost:8080 ./coven-server   # prints a link for its host
./coven                                          # paste the link, and log in or pick a name
```

`tools/bundle.sh` builds the app as `Coven.app`, with an icon and the server for *Use this computer* in it. Notifications work only from there. It is for this Mac: giving it to others needs a paid Apple developer account, as the script explains.

macOS translates messages itself on a Mac with macOS 26 and Apple silicon; elsewhere the server can, see [Translation](#translation). After changing `client/native/translate_mac.swift`, run `tools/translate.sh`; Blood doesn't build Swift, so what it makes is kept in the repository.

The server keeps everything in `coven.db` in the folder you start it from, and up to 1 GB of emotes and badges in `pictures` beside it. The app keeps its sign-in in `~/Library/Application Support/Coven`, on Linux in `~/.local/share/coven`, on Windows in `%LOCALAPPDATA%\Coven`, or in `$COVEN_HOME` if you set it.

On Linux and Windows, Ctrl takes the place of ⌘ in the keys below. Spelling and see-through windows are only for Mac.

| Keys in the app | |
|---|---|
| ⌘K | Go to a tab, a split or a channel by a part of its name |
| ⌘T, ⌘D, ⇧⌘D | Add a channel in a new tab, beside or below |
| ⌘W, ⇧⌘W | Close the split, or the window |
| ⇧⌘T | Open the last tab or split you closed again, where it was |
| ⌘L | Show another channel in this split |
| ⇧⌘Enter | Show only this split, and all of them again |
| ⌘N, ⇧⌘N | Move the split or the tab to a window of its own |
| ⌥⌘←, ⌥⌘→, ⌥⌘↑, ⌥⌘↓ | Go to the split on that side; elsewhere without Ctrl |
| ⌘1 to ⌘9 | Go to a tab |
| ⌃Tab, ⌃⇧Tab | Go to the next tab, or the one before |
| ⌘F, ⇧⌘F | Search this channel, or all your channels |
| Page Up, Page Down, Home, End | Scroll, and go to the top or the newest message |
| ⌘E | Find an emote or emoji to write |
| ⌘B | Show or hide the tabs |
| ⌘+, ⌘-, ⌘0 | Text size |
| ⌘, | Settings |
| Tab, ⇧Tab | Complete an emote, a name or a command, and go to the next or the one before |
| Enter, Esc | Send; stop answering, close the thread or whatever else is open, or go to the newest message |
| ⌃Enter | Send, and keep the text in the box |
| ↑, ↓ | In the message box, what you sent before in this channel, and back to what you were writing. In a list above it, choose |
| ⌘R | Answer the last one who mentioned you; again for the one before |

Settings, *Keys* has them all, and more that have no key at first. Click + there and press the key you want, or click a key to take it away. A key can also run a command. If a key already does something else, Coven says what and asks. It says so too when a key belongs to the system or is needed for writing. *Set all to standard* brings the list above back. Keys are for this device only.

A search finds whole words, `"a phrase"` and `from:NAME`, newest first. In merged channels it looks through all of them. Click a message to see it in its chat. More can be asked as in Chatterino: `has:link`, `in:CHANNEL`, `badge:mod`, `regex:PATTERN`, and `is:` with `sub`, `reply`, `deleted`, `system`, `first-msg`, `cheer-msg`, `redemption`, `shared`, `watch-streak` or `announcement`. A `!` or `-` in front asks for the opposite, and commas mean "or".

## Filters

A filter says which messages a split shows, such as only those from mods. Make one in Settings, under *Filters for splits*, by clicking what you want or by writing it; the app says what is wrong and how many messages would pass. Then right-click a split's title, or click *Filter* there, or the funnel in a narrow split, to put it on. With several, a message must pass them all. The language is Chatterino's, so filters made for it work here, along with `flags.charity_message`, `charity.amount`, `charity.currency`, `charity.name`, `flags.follow`, `flags.raid` and `flags.activity`. *Help* beside the form lists what they can ask for, with examples.

## Tabs and splits

Drag a split by its name to a side of another one, to an edge of the window or to another tab, or beside the tabs to give it one of its own. Dropped in the middle of a split, the two change places. Drag a tab to move it. Right-click either for a menu, and double-click a tab to give it a name of your own. A tab can also be set to light up for highlights only. Tabs are the same on all your devices. On a Mac, move the window by an empty spot of the bar at the top or by the dots at its right, or hold ⌘ and drag a tab.

Drag a split or a tab out of the window, or choose *Move to a window of its own* in its menu, and it gets a window. That one has tabs and splits like the first, and you can drag from one to the other. Close it, and its tabs go back to the main window; close the main window, and all come back the next time, where they were. Which tabs have a window of their own is only for this device: your other ones show them all in one. Settings are always in the main window. Wayland on Linux doesn't tell an app where its windows are, so there they come back with their size but not their place, and dragging to another window doesn't work.

While you add a channel, *Or show* has splits that aren't one channel's chat:

- *Mentions* has the messages from all your channels that mention you or that a highlight shows there, also from while the app was closed.
- *Live* says which of your channels are live on Twitch, Kick and YouTube, and which others you follow on Twitch. Only those you follow need a login on Twitch, and a login from before Coven had this must be made again.
- *AutoMod* has what Twitch holds back in all channels where you are a moderator, also from restricted people.
- *Activity* shows subs, memberships, bits, Kicks, Super Chats, Twitch charity donations, channel point rewards, raids, watch streaks and Twitch follows across one channel, several merged channels, or all of them. You can open one beside a chat from its title's menu, switch a split between chat and activity, have more than one for the same channel in a tab, and hide kinds or put a split filter on it. Follows on Twitch come only where you moderate, and channel point rewards without a text only in your own channel. The server shows them to nobody else.
- *Whispers* has the whispers of your Twitch accounts.
- *Watching* has the chat of the channel you have open in your browser.

## What you watch in the browser

The split *Watching* follows your browser: open a Twitch, Kick or YouTube channel there, and its chat is in Coven, where you can write as in any other. On any other page it stays with the last one. This needs an extension, for Chrome, Edge, Brave, Vivaldi, Opera, Arc, Chromium or Firefox:

1. In Coven's settings, under *Browser*, press **Connect** beside your browser.
2. Download `coven-extension-….zip` from the [latest release](https://github.com/datagutt/coven/releases/latest) and unpack it where it can stay.
3. In Chrome and those like it, open `chrome://extensions`, turn on *Developer mode*, press *Load unpacked* and choose the folder. In Firefox, version 140 or later, open `about:debugging#/runtime/this-firefox`, press *Load Temporary Add-on* and choose `manifest.json` in the folder. Firefox forgets it when it closes, until Mozilla has signed it.

A channel you don't have is only visited. It gets no tab, and ten minutes after you left it the server erases what was said there and forgets its name. *Keep this channel* in the menu of the split's title makes it yours. Only one channel is visited at a time, on all your devices together. On Linux, a browser from Flatpak can't start other programs, so it can't talk to Coven.

**What the extension sees:** the addresses of your tabs on twitch.tv, kick.com and youtube.com, and on a YouTube video whether it is live. It has no access to other sites or your history, and it doesn't run in private windows. **Where it goes:** the name of the channel in front, or the id of the live video, goes to the Coven app on the same computer, through a program your browser starts and not over the network. The app keeps only the last one, and only while the split is in one of your tabs does it ask your server for that chat.

## What is on

A red dot says that a channel is live, in the title of its split and on its tab. After the name stands for how long, how many watch, the game and the stream's title, as much as fits; point there for all of it. You choose what stands there in Settings, under *Chat*. *Show only live tabs* in the menu of a tab hides the others, but never the one you are on. None of this needs a login. The server asks once a minute for all channels on Twitch, and for each channel every two minutes on YouTube, and on Kick unless the host has an app there.

Coven can tell you when a channel goes live: right-click a split's title, or choose channels or all of them in Settings, under *Notifications*. It has a sound of its own if you like. The chat gets a line when a stream starts and ends.

**Streamer mode** hides from your viewers what isn't theirs to see. It comes on by itself while OBS, Streamlabs, Twitch Studio, XSplit, PRISM or vMix is open, and a crossed-out eye beside the gear says so. Then there are no notifications or sounds, and whispers, your notes about people, accounts, devices, links, whom you ignore and what AutoMod holds are covered until you press *Show*. Lines about timeouts, bans and deleted messages are left out. Each of these has a switch in Settings, and one more hides how many watch.

## Coming from Chatterino

In Settings, *Import from Chatterino* finds Chatterino's settings on this computer and shows what Coven can take over: tabs with their names, splits and windows, those with mentions, whispers, live channels, AutoMod and what you watch in the browser too, highlights, ignored phrases, nicknames, filters, notes about people, which badges are shown, your own commands, moderation buttons and timeout lengths, and on this computer also which channels to tell you of when they go live, what stands in the titles of splits, and streamer mode. Press *Import* and they are added on all your devices, beside what you have. The keys you changed there and how chat looks come too, the keys for this device only. Doing it again adds nothing twice. If you had no channels in Coven yet, the tabs also go to the side of the window where Chatterino had them, and lines about moderators and marks on the scrollbar that you had turned off there are off here; *Chat* in Settings changes that.

What Coven can't do the same way stays behind, and the page says what and why. That goes for the colours you gave people. Logins don't move, so log in to Twitch in Coven if you haven't. If Chatterino is somewhere unusual, such as a portable one on Windows, choose one of the files in its `Settings` folder.

## Highlights

Settings, *Highlights* takes a word and Enter. *More* finds parts of words, patterns (regex), chatters and badges too, and gives each its own colour and sound. Your name, answers to you, subs, first messages and the rest that Coven highlights by itself are in the same list, to change or turn off. The list is on all your devices. Sound files stay on the device where you chose them; others play their usual sound.

A long list in Settings has a field above it, *Find in this list*, that leaves only the entries with what you type: highlights, ignores, people you blocked, nicknames, filters, your commands and the channels that tell you when they go live. Esc shows them all again. The blocked terms in the mod tools have it too, and look through all of them, not only those on screen.

## Between the messages

Coven says in the chat who was timed out or banned and for how long, and whose message was deleted. Where you moderate on Twitch you also see who did it and why; on Kick everybody sees who. Before a message it says what is special about it: a first message, bits, a reward, or which channel of a shared chat it is from. In a merged split, a message of a shared chat is there once. Twitch only tells the names of a channel's rewards to its owner. When somebody gifts many subs, one notice says who got them, with the rest of the names behind *Show … more names*. A gift to you always has a line of its own.

When you come back to a chat, a line shows where you stopped reading. The scrollbar has marks for that, and for highlights, mentions and subs. Settings, *Between the messages* under *Chat*, turns each of these off.

If you logged in to Twitch before Coven could do this, log in once more to see who did what and why, the names of rewards, and charity campaigns and donations.

While your own channel runs a charity campaign on Twitch, a bar above its chat and activity splits shows what has been raised and the goal. Only you see it, because Twitch tells it to the owner of the channel alone. *More* opens the description and link, and the cross closes the bar on this device. Donations are in the chat and in activity feeds for everybody, when Twitch announces them there.

## Hide, replace and rename

Settings, *Ignores* takes a word and Enter, and messages with it are hidden from then on. *More* finds parts of words and patterns (regex) too, or puts other text in place of what it finds: with `(\w+)ing` and `\1in`, "chatting" becomes "chattin". People you blocked on Twitch are hidden while you are logged in there, and you can block somebody from their user card. The server keeps everything as it was, and a search finds it.

Settings, *Nicknames* shows somebody under another name wherever Coven names them. You still mention them by their real one.

## Threads, emotes and links

Click the line above an answer, or right-click a message and choose *Show thread*, to see the whole conversation from its first message, however old. It lies over the upper part of the chat, and what you write there answers the first message. Press *Reply* on another to answer that one, or × beside *Replying to* to write to the chat instead. *Follow* highlights new answers and puts them in *Mentions*; threads you write in are followed by themselves, until you press *Unfollow*. YouTube has no answers. `/reply NAME text` answers the last message of somebody.

Rest the pointer on an emote or badge for a larger picture, its name, where it is from and, for most emotes from 7TV, BetterTTV and FrankerFaceZ, who made it. Right-click an emote to copy its name or address or to open its page.

Resting on a link can show the page's title, where the link really leads and a picture. That is off until you turn it on in Settings, *Link previews* under *Chat*: your server looks at the page and is seen there, and if it runs on your own computer, that is your own internet address. Some people post links just to collect those. A page is only looked at when you rest on its link, never because it was posted, and never at an address in your own network.

## Translation

Right-click a message to translate it, or turn on *Translate* at the top of a split for everything in it. Settings, *Translation* under *Chat*, has the language, which is the same on all your devices.

On a Mac with macOS 26 and Apple silicon, macOS does it, and the text stays on the Mac. On Linux, Windows and other Macs the server does it, once its host has turned that on, and until then the app says so. The server hands messages to [LibreTranslate](https://libretranslate.com), a free program that the host runs too, so chat goes to no translation company. It gets only messages from the chats you read, and of those only what is on somebody's screen with *Translate* on, or what somebody asked for. Whispers, what AutoMod holds and lines about moderation are never sent there. It learns the text, without who wrote it and who asked.

### Turning it on for a server

**LibreTranslate is much bigger than Coven.** Coven itself is happy on a machine with 256 MB. LibreTranslate with only English and Spanish took up to 660 MB of memory, and 1.3 GB of disk. Give it 1 GB of memory of its own, and more for more languages. On a small machine it can push Coven out of memory, so don't try it there. A message takes about a quarter of a second on a fast computer.

With Docker, `compose.yaml` has it, turned off. Put this in a file called `.env` beside it and run `docker compose up -d`:

```sh
COMPOSE_PROFILES=translate
COVEN_TRANSLATE_URL=http://translate:5000
COVEN_TRANSLATE_LANGUAGES=en,es,de
```

Take only the languages you need, by their [codes](https://libretranslate.com/languages), such as `nb` for Norwegian, and always with `en`: other languages are translated by way of English. The first start downloads them. It can't be reached from outside.

If you run LibreTranslate yourself, put its address in `coven.toml` as `url` under `[translate]`, and `key` if it asks for one. Use `https` unless it is on the same machine or network. For Coven on your own computer, the address goes in Settings, *Translation*.

Messages are translated one at a time and remembered for an hour or two. Everybody on the server shares that, in turns, up to about 60 new translations a minute each. In a very busy chat some messages therefore stay as they are.

## How chat behaves

Settings, *Chat* has what is only for this device: how fast the wheel scrolls, whether messages that nearly repeat another are dimmed or hidden, whether many gifted subs share one line and how many names it has, whether Coven's own grey lines fold, whether emotes move always, only while you are in Coven or never, and whether emotes from 7TV, BTTV and FFZ show. *Window* there keeps Coven above other windows, but not on Linux with Wayland. Right-click a message to copy it, also with its name and time.

## Themes

Settings, *Colours and fonts* changes how Coven looks: colours, fonts, spacing and what a message shows, for everything or for one channel. That includes seconds in the time, how large emotes are, the colour of @names, and after how many lines a long message is shortened. Your themes are on all your devices. You can send one as text, or share it with the others on your server.

A theme can also let what is behind the window shine through, blurred like frosted glass: *See-through*, under the theme's colours. It is off in the themes that come with Coven. Menus, cards and the message box stay solid, and so does everything while the Mac is set to reduce transparency. If you capture the window in OBS, use a solid theme: a capture of one window leaves out what is behind it, so your scene would show through the chat instead.

## Settings of the server

They are in a file called `coven.toml`. Copy [the example](config/coven.example.toml), which explains them all:

- With Docker: `cp config/coven.example.toml config/coven.toml`, change it, then `docker compose restart coven`.
- Without: copy it to the folder you start the server in, or anywhere and say where with `COVEN_CONFIG`.

Messages are kept for 90 days. `keep_days = 0` keeps everything anyone said; then watch the disk, because the database only grows. Every setting can also be an environment variable, such as `COVEN_KEEP_DAYS` or `COVEN_TWITCH_ID`, and then that wins.

You can change who comes in, the front page, how long messages are kept and who may search while the server runs, at `/admin` on it. What `coven.toml` or the environment sets is shown there, but can't be changed there.

### Messages from before Coven was reading

Coven has what was sent while it was reading a channel. For Twitch it can also fetch what was sent before you added the channel, and while the server was off or cut off. Those messages come from [recent-messages.robotty.de](https://recent-messages.robotty.de/), which isn't part of Coven or Twitch, and which then learns which Twitch channels your server reads. So this is off, and nothing is sent there until you turn it on: with `recent_messages = true` under `[twitch]`, with `COVEN_TWITCH_RECENT_MESSAGES=true`, or, for Coven on your own computer, under Settings, **This computer**.

The service has at most 800 messages of a channel, from the last 24 hours. It starts collecting a channel when somebody first asks for it, so for a small one there may be nothing the first time. The line that tells of a gap says whether it was filled, and disappears if nothing was sent then. Fetched messages are kept as long as the others, and your highlights and ignores work on them, but they give no notifications and light no tab as a mention.

## Kick and YouTube

Add a Kick channel by its link, like `kick.com/NAME`. A name alone means Twitch. Reading needs no account. Under Settings you can have each channel's platform shown as an icon instead of its name.

Add a YouTube channel by its link or `@NAME`. Its chat shows while it streams, and only then can you write there.

Kick has no official way to read chat without one, so the server listens to the public service Kick's own site used. If Kick moves it, the server's log says that Kick has probably changed its chat service. Update Coven, or put the new address in `coven.toml` as `chat = "CLUSTER/KEY"` under `[kick]`.

## Sending and moderating

Reading needs no Twitch account. To let people log in, the host registers an app with Twitch once:

1. Open [Twitch's developer console](https://dev.twitch.tv/console/apps/create). The account needs two-factor authentication.
2. Pick any name, `http://localhost` as the OAuth redirect URL (Coven doesn't use it), the category *Chat Bot* and the client type *Confidential*. A *Public* one works too, without a secret: then there are no [more mod tools](#more-mod-tools), and a login ends when the server is off for 30 days.
3. Make a client secret, then put the client ID and the secret under `[twitch]` in `coven.toml`, see [Settings of the server](#settings-of-the-server), and restart the server.

For Kick the host registers an app too:

1. Open [Kick's developer settings](https://kick.com/settings/developer) and make an app. The account needs two-factor authentication.
2. Set the redirect URL to your server's address and `/v1/kick/callback`, such as `https://chat.example.com/v1/kick/callback`. It must match the `url` setting exactly. On one Mac use `http://localhost:8080/v1/kick/callback`, not `127.0.0.1`.
3. Let the app read user and channel information, write to chat, and moderate: ban users and delete messages.
4. Put the client ID and the secret under `[kick]` in `coven.toml` and restart the server.
5. If people should be able to change the title and category of their own stream from Coven, let the app change channel information too, and set `stream = true` under `[kick]`. Whoever logged in before that must do it again for these commands.

For YouTube there are two ways, and both can be used. Either the host makes one Google app for everybody, or each person makes their own, see below. For the host's:

1. Make a project in [Google's console](https://console.cloud.google.com/projectcreate) and turn on the [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) in it.
2. Fill in the [consent screen](https://console.cloud.google.com/auth/overview) and choose *External*. Then press *Publish app* under Audience. Until you do, only people you list there can log in, and every login ends after 7 days.
3. Make a [client](https://console.cloud.google.com/auth/clients) of the type *Web application*. Its authorised redirect URI is your server's address and `/v1/youtube/callback`, such as `https://chat.example.com/v1/youtube/callback`. It must match the `url` setting exactly. Google takes only HTTPS, or `http://localhost:8080/v1/youtube/callback` on one Mac.
4. Put the client ID and the secret under `[google]` in `coven.toml` and restart the server.

What you accept with that:

- Google hasn't checked your app, so it warns everybody who logs in. They get past it with *Advanced*. At most 100 people can ever log in through the app, and Google never gives a place back. Both end only if Google verifies the app.
- Google asks people to let the app "manage your YouTube account". There is no smaller permission for writing in live chat. Coven uses it only for live chat, and to read the channel's name.
- Everybody shares 10,000 units a day: a message or a deleted message costs 20, a ban, timeout or unban 200, so 500 messages or 50 bans. When they are gone Coven says so, and goes on after midnight in California. Reading costs nothing and never stops.

**Your own Google app** gives you those units for yourself. Make it like the host's, with the address Settings shows you, but if Google offers the user type *Personal*, choose that instead of *External*: then only your own Google account can log in, without the warning and without publishing. Google doesn't let you change that type later. Under Settings, choose to use your own Google app and enter the ID and the secret. The server keeps them like a login and never sends them back. Its host could still read them. Removing the app there logs out the channels that use it.

Then each person logs in under Settings in the app. The server keeps the login. The app never sees it.

Point at a message for its buttons, right-click it for a menu, or click a name for the user card. Links open in your browser; right-click one to copy it.

The user card shows somebody's picture, when the account was made, how many followers it has, since when they follow the channel, their badges, how long they have subscribed and what they wrote. From it you copy their name or ID, give them a nickname or block them on Twitch, and in your own Twitch channel make them a moderator or VIP. You can also write a note there that only you see, on all your devices. It then stands small after what they write; Settings, *Chat* turns that off. Coven asks only the platform itself, with your login on Twitch and YouTube, so without one the card says less. YouTube doesn't tell who follows a channel.

Settings, *Chat* also has a switch for each kind of badge: the platform's, 7TV's, BetterTTV's, FrankerFaceZ's and Chatterino's.

While you write, a list above the message box suggests emotes after `:` and two letters, people after `@`, and commands after `/` at the start, with what each does. It has only the commands that you can use in that chat. **Enter sends what you wrote**, unless you chose something in the list with the arrow keys. Tab takes the first. Tab also completes the start of any word without the list. After a name at the start of a message comes a comma, which you can turn off under Settings, Chat.

Everywhere you have `/user NAME`, `/uptime`, `/popout` and `/clearmessages`, which empties the chat for you alone. Moderators have `/timeout NAME [10m] [REASON]`, `/ban NAME [REASON]` and `/unban NAME`. Twitch has more, such as `/me`, `/block NAME`, `/color COLOR` and, in your own channel, `/mods`, `/vips`, `/marker`, `/settitle TITLE` and `/setgame GAME`. The last two also work on Kick if the host allows it, see above. A command Coven doesn't know is refused, never said in chat.

Under Settings, *Commands* you can make your own: `/hug` with the text `/me hugs {1}` says what you would otherwise type. They are on all your devices, and can be put in the menu of a message.

The face beside the message box, or ⌘E, shows every emote you can write there: the channel's, those of 7TV, BetterTTV and FrankerFaceZ, your own from subscriptions and those that 7TV lets only you use, and emoji. Type to search, choose with a click or with the arrows and Enter, and hold Shift to choose several. Right-click one to make it a favourite; favourites and the last used are on all your devices. Someone who logged in to Twitch before Coven had this has to log in again in Settings to see their own emotes.

When emotes are added or removed on 7TV or BetterTTV, they work right away, and a line in the chat says so. The line can be turned off under Settings, *Chat*. For the emotes that only you can use, the server asks 7TV about the Twitch and Kick accounts you logged in with. When you write in a chat, it also tells 7TV which chat that is, no more than once a minute, as 7TV's own extension does. Others then see your paint, your badge and those emotes. Settings, *Chat*, *You on 7TV* turns off both.

On Kick, the emotes for subscribers are shown to everybody, because Kick doesn't say whether you are one. On YouTube there are only emoji: it tells nobody outside which emoji a channel has.

Right-click a name to put it in the message box, or with Shift held to answer that message. Double-click a word to copy it. The message box is edited as any text on a Mac, and grows to six lines. What you hadn't sent is there again when the app starts. It says when you are timed out or banned, and on Twitch when only some may write, or how long slow mode makes you wait. Twitch refuses the same message twice within 30 seconds, so Coven adds something nobody sees to the second. Under Settings, *Chat*, you can turn that off, and have emotes shown as pictures and spelling checked while you write.

On Kick, a timeout lasts whole minutes, up to 7 days, there is no `/me`, and commands only find people who have written in that chat while Coven kept it. Kick doesn't say where an account is a moderator, so every Kick chat has the buttons, and Kick refuses where it isn't. Coven shows what is pinned on Kick, but Kick lets no app pin.

On YouTube, a message is at most 200 characters, and there are no answers, no `/me` and no reasons. A timeout lasts up to a day and can't be ended early, and Coven can only lift bans that it made. Nothing can be pinned from Coven there. If your Google account has several channels, Google asks which one to log in as. Add each one you want, and the message box says which it writes as. YouTube doesn't say where you are a moderator, so a chat has the buttons until something you wrote there shows that you aren't one.

Moderators on Twitch have a **Mod** button at the top of a chat for chat modes, Shield Mode, announcements, shoutouts, clearing the chat, unban requests and blocked terms. In your own channel it also has polls, predictions, raids, ad breaks, moderators and VIPs. Twitch's commands for these work too, such as `/slow 30`, `/followers 10m`, `/shield`, `/announce TEXT`, `/warn NAME REASON` and `/raid NAME`. Polls and predictions are written `/poll 2m | Question | yes | no`. Someone who logged in before Coven had these tools, whispers, or `/block`, `/color` and `/marker`, has to log in again in Settings.

### Buttons, pinned messages and suspicious users

Where you may moderate, the message under the pointer has buttons: Reply, Delete, 10 min and Ban to begin with. Under Settings, *Moderation*, you choose your own. Each has a word or a sign and does a command, such as `/timeout {user} 1h spam`, or says something. The lengths of a timeout on the user card are chosen there too. Both are on all your devices.

A pinned message stands above the chat. The chevron opens it, and the cross closes it for you alone; right-click the split's title to have it back. On Twitch, moderators pin and unpin from a message's menu, or with `/pin [30s to 30m, or end] [TEXT]` and `/unpin`. Twitch tells only moderators what is pinned, so Coven asks about once a minute, and only where somebody who logged in on your server is a moderator.

On Twitch, moderators can watch or restrict somebody, from the message's menu, the user card or with `/monitor NAME` and `/restrict NAME`. Messages from watched people are marked. What restricted people write shows only to moderators, below the chat and in *AutoMod*. Twitch lets no app send it on to the chat, so *Put away* only hides it. Under *Highlights* you choose the colour and sound for them.

There are also `/clip [30s] [TITLE]`, `/delete`, `/banid ID`, `/copy TEXT`, `/openurl ADDRESS`, `/cancelpoll`, `/lockprediction`, `/completeprediction NUMBER` and `/cancelprediction`. What ends a poll or a prediction asks first. Suspicious users, `/clip` and `/chatters` need a new login if you logged in before Coven had them; everything else works as before.

### Several messages in a row

`/spam 5 TEXT` says something up to 20 times on Twitch or Kick, and `/pyramid 3 EMOTE` builds a pyramid up to 10 wide. Coven sends one every two seconds or so, which Twitch allows. Esc stops it, and so does a message of your own there. It also stops when one is refused or deleted, or when you are timed out. In a chat with slow mode or without repeated messages both work only for moderators. Many chats don't like either: whether it is fine there is up to you and their moderators.

### Whispers

Whispers are Twitch's private messages. `/w NAME TEXT` in any Twitch chat sends one, `/r TEXT` answers the last one you got, and the user card has a button for it. The envelope beside the tabs opens all of them, and has a dot when there are new ones. Click a name there to answer. To have them beside a chat, add the channel `/whispers`. Under Settings you can have them shown in every Twitch chat too, and turn off their notifications.

Only you see them: no other user of the server, no search but the one in their own split, and no plugin. Those from people you ignore or have blocked on Twitch are hidden. The server gets them while the app is closed, keeps them as long as messages, and erases them when you log out of that account. Like all it keeps, its host could read them in the database.

Twitch lets only accounts with a verified phone number send whispers, to at most 40 different people a day. It doesn't say when it drops one without sending it. What you whisper on Twitch's own site doesn't show in Coven, because Twitch tells apps only of whispers you get. Kick and YouTube have none that apps can use.

### More mod tools

Twitch keeps some things to its own apps: comments on a user, a user's past bans, timeouts and warnings, the log of who moderated what, and betting on a prediction. Under your account in Settings, **More mod tools** adds them. For that Coven logs in a second time, as Twitch's own TV app. Twitch doesn't offer this to others. It could act against your account for it, and it can stop working any day.

The rest of Coven doesn't need it, and **Turn off** ends only this login. The server encrypts it with the Twitch app's secret, so with a new secret everybody has to log in to it again. To turn all of it off for everybody, the host puts `private = false` under `[twitch]` in `coven.toml`.

## Plugins

Plugins are small JavaScript files that your server runs for you: they add notes to messages, mark or hide them, notify you, answer commands of their own, or write and moderate as you in the channels you choose for that. Add one under Settings, which shows what it asks for. They never see a login. There are three in [plugins](plugins), and [Writing plugins](docs/plugins.md) says how to make one.

## Hosting

On a server of your own Coven is always on, and your phone and other computers reach it from anywhere. A small one is enough: 1 shared processor, 256 MB of memory for Coven and 10 GB of disk. You need a name for it, such as `chat.example.com`, with an A record that points to the server's address, and [Docker](https://docs.docker.com/engine/install/) on the server. Ports 80 and 443 have to be open.

```sh
git clone https://github.com/datagutt/coven && cd coven
cp config/coven.example.toml config/coven.toml   # give it your name and a Twitch or Kick app, see below
echo COVEN_HOST=chat.example.com > .env
docker compose up -d
```

In `coven.toml`, set `host` to your name on Twitch, or to `kick:NAME`. Then open Coven, type `chat.example.com` and log in with that account. That makes you the server's host. For this the server needs an app of yours at [Twitch](#sending-and-moderating) or [Kick](#kick-and-youtube). Without one, or without `host`, `docker compose logs coven` shows a link to paste into Coven instead.

`compose.yaml` starts the image of the latest release, with Caddy in front, which gets a certificate for HTTPS by itself. To bring your messages and logins along from another computer, see [Moving to a server that is always on](#moving-to-a-server-that-is-always-on).

### Who comes in

Everybody signs in with their Twitch or Kick account, and the same account opens the same Coven on every device. Nobody comes in unless the host lets them, or [opens the server to anyone](#a-server-for-everyone). You do that in your browser, at `https://chat.example.com/admin` or with *Manage server* under Settings, *Accounts*. There you can:

- let someone in by their name on Twitch or Kick, which counts for 30 days, or make a link that works once
- let anyone ask to come in, and answer them. The app tells you when somebody asks
- see who has an account and when they last signed in, and remove them with all that is theirs
- turn off signing in with Twitch and Kick, so that only links work

Twitch's login shows a code. Somebody could send you such a code and ask you to allow it, and would then be signed in as you. So only allow one that your own Coven shows. Your other devices say when a new one signs in, and under Settings, *Devices*, you can remove it. *Stop* there ends signing in with an account, for example when it was stolen. For the host both also end what was open in a browser.

People without such an account join with a link and a name. *Add a device* under Settings, *Devices*, then gives them a link for each further device, which a phone can scan.

### A server for everyone

The front page of your server, at its address, says what you want people to know before they join: a name, a description, your rules, what you keep and who can read it, and how to reach you. All of that is up to you, and what you leave out isn't mentioned. Coven adds how one joins. You write it at `/admin` or in `coven.toml`.

With `join = "open"`, or *Anyone with a Twitch or Kick account can join*, nobody waits for you. An open server differs in these ways, until you choose otherwise:

- It takes 50 users with 30 channels each. When it is full, others can ask, as with `join = "ask"`.
- Only you can search what was said and see a person's earlier messages, and moderators in their own channels.
- Somebody you remove can't join again until you let them in.

Everybody still sees only the channels they added themselves. The host can read everything that is on the server. `/admin` shows what is true with your settings, to help you write about privacy.

Twitch's [developer agreement](https://legal.twitch.com/en/legal/developer-agreement/) forbids public collections of its chat. Keep the chat of an open server for a few days at most and leave searching off.

### Who doesn't want to be kept

At `/leave-me-out` on your server, people who write in chats can say that it mustn't keep what they write. They show who they are with a login on Twitch or Kick, which gives Coven nothing but their name. The server then erases what it has of theirs, also where an answer quotes it, and erases what they write later within an hour. Until then it is shown, so that moderators can do their work.

If somebody asks you instead, do it for them under *Left out* at `/admin`, by the name they write under. On YouTube that is the only way. A backup you made still has their messages, and so do apps that are open, until they load the chat again. The lines that tell what a moderator did to them stay.

### Updating

To update, run `git pull && docker compose pull && docker compose up -d`. App and server often need the same version, so update both. Before you do, take a copy of the database: it holds everything, logins too, and an older Coven can't read it afterwards. This stops the server, copies its folder to `backup`, and starts it again:

```sh
docker compose stop coven && docker compose cp coven:/data backup && docker compose start coven
```

`coven.db` and `coven.db-wal` in there belong together. The newest of everything is in the second one, so `coven.db` alone can be nearly empty.

To run the code you have instead of a release, use `docker compose up -d --build`. That takes more memory than a small server has.

A phone that waits for notifications keeps a connection on which nothing is said for up to half an hour. If you put another proxy than this one in front, it must leave such a connection open, which nginx does only with a longer `proxy_read_timeout`.

Run the tests with `blood test`. `tools/try/try.sh` runs the server and the app against a pretend Twitch, Kick and YouTube, without a window, and takes pictures of it.

### Coven's own words

A text that users see is written in English, inside a call that looks for its translation: `a.t("Log out")`, `a.fill("Open {site}", [("site", .Text(site))])` or `a.count(n, "1 message", "{n} messages")`. Write whole sentences, not pieces. The Norwegian is in `libs/words/norwegian.blood`. You don't have to know any: `tools/words.py` lists what has no translation, and only fails for translations that nothing uses or whose `{names}` are wrong. The whole app is translated, and what the server writes is not yet. [The plan](docs/languages.md) has the rest.

## Read more

- [What we're building](docs/spec.md)
- [Words we use](docs/glossary.md)
- [Writing plugins](docs/plugins.md)
- [Decisions, and why](docs/decisions.md)
- [What the first tests showed](docs/tests.md)
- [Making a release](docs/releasing.md)

Coven's code is under the [MIT licence](LICENSE). Its name, the cat, the icon and the emotes are not: a fork that you publish needs [its own](brand/README.md). Twitch, Kick and YouTube belong to their owners, who have nothing to do with it. The names of emoji are from [gemoji](https://github.com/github/gemoji), under the MIT licence.
