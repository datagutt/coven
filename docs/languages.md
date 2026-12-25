# Coven in more languages

A plan, made on 25 December 2026. Step 1 and the first half of step 2 are built: all of Settings is in Norwegian. The owner has seen the page *Accounts* and likes how it sounds.

The owner wants the app in Norwegian and English first. This is about Coven's own words: buttons, settings, errors, the server's pages. Translating what people write in chat is there already and stays a setting of its own, since someone can use Coven in English and still want French chat in Norwegian.

## What there is to translate

Counted roughly by a script, which also takes some texts nobody sees:

| | Texts | Words | With names or numbers in them |
|---|---|---|---|
| The app | 1,440 | 11,800 | 220 |
| The server | 510 | 4,500 | 170 |
| What both share, mostly descriptions of commands and the errors of filters | 200 | 1,400 | 20 |

About 25 places choose between "1 day" and "2 days", some sentences are put together from pieces, and months, times and numbers are written the English way. The server sends whole English sentences to the app. The Android prototype has hardly any words of its own, so this is best done before it grows.

Blood has no library for this. It also can't put a file of ours into the program as a constant yet ([blood#4040](https://github.com/anomalyco/blood/issues/4040)), so translations are Blood source for now.

## How it works

**The English stays where it is.** A text is written in the code as today, inside a call that looks for its translation:

```blood
button(a, mut v, "leave", a.t("Close split"), false, .Leave)
a.fill("Messages from {name} are hidden.", [("name", .Text(who))])
a.count(n, "1 message", "{n} messages")
```

So the code still reads as English, a text without a translation shows in English instead of breaking, and nearly all of the 825 tests that compare texts stay as they are. The other way, a name for each text (`split.close`), would mean making up 2,000 names and looking each one up to know what a screen says.

**One file for each language**, in a small package `libs/words` that the app, the server and the phone share:

```blood
("Close split", "Lukk ruten"),
("Messages from {name} are hidden.", "Meldinger fra {name} er skjult."),
```

- Sentences are whole. Those put together from pieces become one text for each case, because word order differs between languages.
- Where English has one word for two things, the text gets a note that isn't shown: `"Open#the filter is open"`. A `#` that belongs to the text, as in an address, goes in a `{name}`, or the rest of the text would be taken for a note. `tools/words.py` fails for that.
- A text that isn't written where it is shown, such as one from the server or a page's name, goes through `a.known(text)`, which leaves alone what it doesn't know. Where the app itself writes it, `words.mark("...")` tells the script that it is translated.
- Where the reason for something is a sentence of its own, as in "This pattern doesn't work: …", `a.why(text)` translates both.
- A marked text with a number in it is made with `words.numbered("… {n} …", n)`, and `known` finds it again.
- Functions that don't have the app take `tongue: words.Words`, which is English unless they are given another.
- A language brings its own rule for numbers. Norwegian has the same two forms as English. Polish has three, and gets room for them.
- Names and numbers in a text are typed: a name, a count, a length of time, a day. The language decides how "1 h 15 min", "1,234" and "24 Dec" are written. In Norwegian that is "1 t 15 min", "1 234" and "24. des.". Decimals and lists ("a, b and c") go the same way, through `decimal`, `listed` and `one_of`.

Tried with 1,500 made-up texts: it builds in a second, loads in under a millisecond, and finding 300 texts takes about 0.01 ms, or 0.03 ms when all have a name to fill in. That is nothing beside drawing a frame.

**The server sends the text and its values apart**, `"{name}" isn't a {platform} channel name.` and the two values, and the app translates it. The server needn't know the language of each device, and two people on one server can each have their own. Its log stays English. This changes the protocol, so app and server must be updated together that time.

**The server's pages**, such as the landing page and the ones for logging in, follow the language the browser asks for.

**Which language:** a setting in the app, *As this computer*, *English* or *Norsk*, kept for each device. It follows the computer by itself, which the owner decided. Every kind of Norwegian (`nb`, `nn`, `no`) gives Bokmål. It changes at once, without a restart. The search in Settings finds the English words too, as guides and other people use them.

## What stays English

- What is typed: commands (`/ban`), filters (`message.content`), the keys in `coven.toml`, what plugins call.
- What others wrote: chat, Twitch's own notices and errors, themes and plugins by name.
- The server's log, the docs and the release notes.

## The steps

Each can be released by itself, since what isn't translated yet is in English.

### 1. The package and one screen: built

What was tried is in [tests.md](tests.md#coven-in-norwegian-the-first-page-of-settings-passed-in-the-scripted-app). `libs/words`, the language setting, days, times and numbers, and all of Settings' first page in Norwegian. With it come the two things that keep it whole:

- **`tools/words.py`**, run with the other checks: lists texts without a translation, translations no longer used, and those whose `{name}`s differ from the English. A missing translation is reported but doesn't fail the check, so that nobody has to know Norwegian to send a change. Before a release the list must be empty.
- **A made-up language** for the scripted app, `[Ċļöšé šþļîţ ~~~]`, a third longer than English. In its pictures, a plain English text is one we forgot, and a cut-off one has too little room.

As built:

- The setting is at the end of the first page, *Accounts*, so that the whole page can be judged at once. The list of pages and the search are in Norwegian for all pages, and what is on the others is English.
- Days, clock times, lengths of time and thousands are in `libs/words` with tests, but nothing on that page shows any. The chat still writes them the English way, until step 2.
- The script also fails for a translation that is there twice, and for a call whose text isn't a plain one written right there, since it can't follow that.
- A few fixed texts that the server sends to that page are already translated in the app, by their English. Those with names in them stay English until step 3.
- On Windows the app asks for the language of Windows' own words. What translating chat goes by there is how dates are written, which is often Norwegian where Windows is in English.

*Good enough when:* the owner has seen that page in Norwegian and likes how it sounds. That is so.

### 2. The rest of the app: Settings built

Every screen, menu, notification and message, in parts small enough to read: message box and splits, moderation, settings, highlights and filters, streaming, plugins, import. Buttons that choose between a word and an icon by room use the width of the translated word. The three words in the native file dialogs come along.

All pages of Settings are in Norwegian, with their forms, the import from Chatterino, *This computer* and the theme editor with its sharing. What was tried is in [tests.md](tests.md#coven-in-norwegian-all-of-settings-passed-in-the-scripted-app).

- The search in Settings finds every part by its Norwegian and by its English words. It draws every setting twice for that, once for each letter typed, and that can't be told from English by the time it takes.
- Buttons that don't fit beside each other go to the next line. `client/button_rows.blood` guesses their width from the number of letters, since the window library doesn't wrap rows.
- The mod buttons everybody starts with have English words, which are kept with the user's own. Settings shows them in Norwegian, and the chat in English.
- The chat's functions are used by the theme editor's sample too, so "Replying to" is in English there.

What is left of this step: the first screen, the chat and its message box, tabs, menus, titles of splits, the user card, mod tools beside the chat, find, mentions, whispers, what is on air, and notifications. So are the words in the system's file dialogs, and most of the reasons why a pattern doesn't work, which come from the library.

Settings names a few buttons that are still in English, such as Reply. Those names change when the buttons do.

*Good enough when:* the pictures in the made-up language show no English and nothing cut off, also in narrow splits.

### 3. The server

The texts it sends, the descriptions of commands, errors in filters, and its pages.

*Good enough when:* a wrong name, a refused ban and a full login are all in Norwegian in one app and in English in another on the same server.

### 4. Norwegian, read through

By the owner, on a page with the English beside the Norwegian and a picture of where it is. Then a note in the README on how to add a language: one file and one line.

## Words agreed on

By the owner. They are everywhere, so they came before the rest:

| English | Norwegian |
|---|---|
| split | rute |
| tab | fane |
| ban, unban | utestenge, slippe inn igjen |
| timeout, mod, raid, emote, streamer, sub | the same |
| highlight | utheving |
| badge | merke |
| whisper | hvisking |

"Uthevinger", "Tillegg" for plugins and "spådommer" for predictions are fine with the owner too. In Settings the rest is "mønster" for a pattern, "hurtigtaster" for keys, "strøm" for a stream and "går direkte" for going live. "Watch streak" stays as it is.

The tone is as in English: short, "du", no "vennligst".

## Not in this plan

- Languages written from right to left. Blood's window library still has faults with them on Windows and Linux ([blood#2076](https://github.com/anomalyco/blood/issues/2076), [blood#2487](https://github.com/anomalyco/blood/issues/2487)), and every screen would have to be mirrored.
- Nynorsk, until someone wants to write it.
- The website, coven.im, which stays in English. Decided by the owner.
- Translations by machine that nobody has read. The first Norwegian is a draft until step 4 is done, and the app says so beside the setting.
