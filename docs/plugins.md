# Writing plugins

A plugin is one JavaScript file that your Coven server runs for you. It sees messages in the channels you choose. It can add notes to them, mark them, hide them and notify you, answer commands of its own, and, where you allow it, write in chat and moderate as you. It never sees a login: it asks, and the server does it or doesn't.

```js
export const spec = {
  name: "Questions",
  about: "Marks questions, and counts them with /questions",
  rights: ["messages", "highlight", "store"],
  commands: { questions: "says how many there were" },
};

export async function run(ctx) {
  if (ctx.command) return ctx.answer(`${ctx.store.count ?? 0} questions so far`);
  if (!ctx.message.text.includes("?")) return;
  ctx.highlight();
  ctx.store.count = (ctx.store.count ?? 0) + 1;
}
```

To add it, copy the file's text or an `https://` link to it and press **Add from clipboard** under Settings, or press **Add from a file**. Coven shows what the plugin asks for. It does nothing until you turn it on. To change a plugin, add the new file: one with the same name takes the old one's place and keeps its data. If it asks for other rights than before, it is off until you say yes again.

More to start from: [dice.js](../plugins/dice.js), [link-titles.js](../plugins/link-titles.js) and [replies.js](../plugins/replies.js), which writes in chat.

## `spec`: what it is and wants

| | |
|---|---|
| `name` | At most 40 characters. The only thing that has to be there. |
| `about` | What it does, in a few words. |
| `rights` | A list of the rights below. |
| `hosts` | The web servers it may contact, such as `["api.example.com"]`. At most 10, each by its full name. |
| `commands` | Its commands and what they do, such as `{ dice: "throws dice" }` for `/dice`. At most 5, with a-z and 0-9 in their names. Coven's own can't be taken. |
| `menu` | What it adds to the menu of a message, such as `{ save: "Save message" }`. At most 5, of 30 characters each. |

| Right | Lets it |
|---|---|
| `"messages"` | see messages in the channels the user chooses, and use `ctx.recent` |
| `"notes"` | use `ctx.note` |
| `"highlight"` | use `ctx.highlight` |
| `"hide"` | use `ctx.hide` |
| `"alerts"` | use `ctx.alert` |
| `"store"` | keep data in `ctx.store` |
| `"write"` | use `ctx.say`, in the channels the user chooses for that |
| `"moderate"` | use `ctx.run`, in the channels the user chooses for that |
| `"lines"` | use `ctx.show` |
| `"channels"` | see all channels in `ctx.channels`, and use `ctx.about` |
| `"complete"` | be asked when the user presses Tab |

The user chooses the channels for reading, writing and moderating one by one. None is chosen at first, and only reading can be for every channel.

## `run(ctx)`: what it does

`run` is called each time something happens that the plugin asked for. Each call starts from nothing: variables outside `run` don't last, only `ctx.store` does. What it asked for happens when `run` is done. If it throws, none of it does.

One of these says what happened. The others are null:

| | |
|---|---|
| `ctx.message` | There is a new message. |
| `ctx.command` | The user typed one of its commands: `{ name, text, channel, platform }`, with the name without the slash and the text that came after it. |
| `ctx.picked` | The user picked its line in the menu of a message: the name of the line, such as `"save"`. `ctx.message` is that message. |
| `ctx.timer` | A time set with `ctx.later` has come: the timer's name. |
| `ctx.socket` | Something happened on a WebSocket, see below. |
| `ctx.writing` | The user pressed Tab: `{ word, text, first, channel, platform }`, with the word they were writing, all they wrote, and whether the word is the first. Only `ctx.suggest`, `ctx.store` and `ctx.log` do anything then. |

If the file also has `export function start(ctx)`, that is called when the plugin is turned on or changed, and when the server starts. It is the place to set timers and connect.

A message has:

| | |
|---|---|
| `channel`, `platform` | such as `"forsen"` and `"twitch"` |
| `login`, `name` | who wrote it: the name they log in with, and as shown |
| `text` | what they wrote |
| `badges` | the names of their badges, such as `["Moderator"]` |
| `notice` | what the platform says about it, such as that somebody subscribed, or `""` |
| `reply` | `{ name, text }` of the message it replies to, or null |
| `time` | when it was sent, in milliseconds as `Date.now()` counts them |

### On the message

| | |
|---|---|
| `ctx.note(text)` | Shows a line under the message. At most 200 characters. |
| `ctx.highlight()` | Marks the message as your highlight rules do, but doesn't notify you. |
| `ctx.hide()` | Hides the message. It may show for an instant first. |
| `ctx.alert(text)` | Notifies you of a new message, when Coven isn't in front. At most 200 characters, and 6 a minute for all your plugins. |

The last `note`, `alert` or `answer` in a call counts. Notes and marks stay for the newest 500 or so messages in a channel, until the server restarts.

`text` in `note`, `answer` and `show` can have colours: `[{ text: "live", color: "#9acd32" }, " since 8"]`. Coven makes colours that are too dark to read lighter.

### In a channel

These are about the channel the event is about. To say another, or in a timer, a WebSocket event or `start`, which have none, give `where`: `{ channel, platform }`, or something that has those, such as one of `ctx.channels`.

| | |
|---|---|
| `ctx.say(text, where)` | Writes in chat as you. `/me` works; other commands don't. |
| `ctx.run(command, where)` | Uses a moderator command as you, such as `"/timeout ada 60 spam"` or `"/slow 30"`. Those you can type in Coven work, where you could use them. |
| `ctx.show(text, where)` | Shows a line in the chat that only you see. At most 500 characters, and 30 a minute for all your plugins. It is gone when the app is closed. |
| `await ctx.about(where)` | Tells what is known about a channel. |
| `await ctx.recent(count, where)` | The newest messages there, the newest last. At most 50, and 5 times in a call. Only in channels it reads. |

The server sends with your first account on the platform, or for moderating the first that can. A plugin isn't told about what it wrote itself, so it can't answer itself. If it still sends more than 10 messages and commands in a minute, it is turned off and you are told. All your plugins together can send 10 in 30 seconds. Where Twitch wants a second between messages, they wait for that. Settings shows what was sent and what couldn't be.

YouTube counts what plugins send too: about 500 messages a day, shared by everybody who uses the same Google app.

`ctx.about` returns these. What nobody could say is null:

| | |
|---|---|
| `channel`, `platform`, `id` | the channel, and the platform's number for it |
| `account` | `{ login, name, id }` of the account it would write as |
| `broadcaster`, `moderator`, `vip` | what that account is there. `vip` is only known once you have written there, and only Twitch says `moderator`. |
| `live`, `title`, `game`, `viewers`, `since` | the stream, `since` in milliseconds |
| `modes` | `{ slow, followers, subscribers, emotes, unique }`: seconds between messages, minutes of following or null, and whether the others are on. Only on Twitch. |

### The rest

| | |
|---|---|
| `ctx.answer(text)` | Answers a command or a pick from the menu, on the device where that happened. At most 500 characters. |
| `ctx.suggest(words)` | Suggests how `ctx.writing.word` may go on. Each Tab puts the next in its place. |
| `ctx.channels` | The channels it may know of: `[{ channel, platform, read, write, moderate }]`. |
| `ctx.store` | An object that is kept, also when the server restarts. Change it as you like. At most 16 KB as JSON, so only what JSON can hold. |
| `ctx.later(seconds, name)` | Calls `run` again with `name` in `ctx.timer`, after 1 second to 1 day. The same name again replaces the first, and 0 seconds forgets it. At most 10 at a time. They are gone when the server restarts, so set them in `start`. |
| `ctx.log(...)` | Adds a line to the plugin's log, which Settings shows. It also has what was sent, and errors. The last 30 lines are kept, until the server restarts. |
| `await ctx.fetch(link, how)` | Asks a web server. |
| `ctx.connect(link, how)`, `ctx.tell(link, text)`, `ctx.disconnect(link)` | Use a WebSocket. |

A call can use `say`, `run`, `show`, `later`, `connect`, `tell` and `disconnect` 20 times in all.

### `ctx.fetch`

It returns `{ status, type, location, text }`: the status code, the content type, where a redirect leads, and the page as text. It throws when there is no answer or the link isn't allowed, so put it in a `try`.

`how` can have `method` (GET, POST, PUT, PATCH or DELETE), `headers` and `body`, a text of at most 64 KB: `{ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }`.

- Only `https://` links to `hosts` work, on the usual port, and only to servers on the open internet.
- It doesn't follow redirects. Fetch `location` yourself if its host is one of yours.
- At most 20 headers. Coven writes `Host`, `User-Agent` and those about the connection itself.
- The answer ends after 128 KB.
- 3 pages for each call, and 30 a minute for all your plugins. `ctx.about` counts as one, and in the minute so does `ctx.connect`.
- 5 seconds of waiting in all for each call.

What a plugin sends leaves your server, so only name hosts you trust with it.

### WebSockets

```js
export function start(ctx) {
  ctx.connect("wss://live.example.com/scores");
}

export function run(ctx) {
  if (ctx.socket?.event === "text") ctx.log(ctx.socket.text);
  if (ctx.socket?.event === "close") ctx.later(60, "again");
  if (ctx.timer === "again") start(ctx);
}
```

The connection stays open between calls. `ctx.socket` is `{ link, event, text }`, and `event` is one of:

- `"open"`: from now on `ctx.tell` works.
- `"text"`: `text` has arrived.
- `"close"`: it is over, or couldn't be made, and `text` says why. `ctx.disconnect` doesn't cause one.

The rules for `ctx.fetch` count here too, with `wss://` links, and `headers` in `how`. A plugin can have 3 connections, each to a different link, and a user 5. Only texts work, of at most 16 KB each, and 10 a second or 64 KB; the rest waits. Coven closes a connection that is silent and doesn't answer for 75 seconds, and all when the plugin is turned off or changed. Coven doesn't connect again by itself.

## Limits

- The file can be 30,000 bytes, and you can have 20 plugins.
- A call may work for 200 ms, not counting waits, and use 16 MB of memory.
- All your plugins together get a quarter of a processor core.
- A plugin handles one thing at a time. If it can't keep up, it misses messages, and Settings says so.
- A plugin that keeps failing is turned off. Settings shows the last error and its line.

It is plain JavaScript, with `JSON`, `Math`, `Date`, regular expressions and so on. There is no `import`, no `setTimeout`, and nothing of a browser or Node, so no `fetch`, `document` or `process`. The clock is in UTC.
