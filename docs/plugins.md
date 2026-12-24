# Writing plugins

A plugin is one JavaScript file that your Coven server runs for you. It sees messages in the channels you choose and can add notes to them, mark them, hide them, notify you and answer commands of its own. Only you see what it does. It can't write in chat, moderate or see a login.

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

Two more to start from: [dice.js](../plugins/dice.js) and [link-titles.js](../plugins/link-titles.js).

## `spec`: what it is and wants

| | |
|---|---|
| `name` | At most 40 characters. The only thing that has to be there. |
| `about` | What it does, in a few words. |
| `rights` | A list of the rights below. |
| `hosts` | The web servers it may fetch from, such as `["api.example.com"]`. At most 10, each by its full name. |
| `commands` | Its commands and what they do, such as `{ dice: "throws dice" }` for `/dice`. At most 5, with a-z and 0-9 in their names. Coven's own can't be taken. |

| Right | Lets it |
|---|---|
| `"messages"` | see messages in the channels the user chooses |
| `"notes"` | use `ctx.note` |
| `"highlight"` | use `ctx.highlight` |
| `"hide"` | use `ctx.hide` |
| `"alerts"` | use `ctx.alert` |
| `"store"` | keep data in `ctx.store` |

## `run(ctx)`: what it does

`run` is called once for every new message and once for every command. Each call starts from nothing: variables outside `run` don't last, only `ctx.store` does. What it asked for happens when `run` is done. If it throws, none of it does.

`ctx.message` is the message, or null for a command:

| | |
|---|---|
| `channel`, `platform` | such as `"forsen"` and `"twitch"` |
| `login`, `name` | who wrote it: the name they log in with, and as shown |
| `text` | what they wrote |
| `notice` | what the platform says about it, such as that somebody subscribed, or `""` |
| `reply` | `{ name, text }` of the message it replies to, or null |
| `time` | when it was sent, in milliseconds as `Date.now()` counts them |

`ctx.command` is the command, or null for a message:

| | |
|---|---|
| `name` | without the slash |
| `text` | what was typed after it |
| `channel`, `platform` | where it was typed |

What it can do:

| | |
|---|---|
| `ctx.note(text)` | Shows a line under the message. At most 200 characters. |
| `ctx.highlight()` | Marks the message as your highlight rules do, but doesn't notify you. |
| `ctx.hide()` | Hides the message. It may show for an instant first. |
| `ctx.alert(text)` | Notifies you, when Coven isn't in front. At most 200 characters, and 6 a minute for all your plugins. |
| `ctx.answer(text)` | Answers a command, on the device where it was typed. At most 500 characters. |
| `ctx.store` | An object that is kept, also when the server restarts. Change it as you like. At most 16 KB as JSON, so only what JSON can hold. |
| `await ctx.fetch(link)` | Gets a page. |

The last `note`, `alert` or `answer` in a call counts. Notes and marks stay for the newest 500 or so messages in a channel, until the server restarts.

### `ctx.fetch`

It returns `{ status, type, location, text }`: the status code, the content type, where a redirect leads, and the page as text. It throws when there is no answer or the link isn't allowed, so put it in a `try`.

- Only `https://` links to `hosts` work, on the usual port, and only to servers on the open internet.
- It doesn't follow redirects. Fetch `location` yourself if its host is one of yours.
- It only gets pages. It can't send anything but the link, or set headers.
- The text ends after 128 KB.
- 3 pages for each message or command, and 30 a minute for all your plugins.
- 5 seconds of waiting in all for each message or command.

What a plugin puts in a link leaves your server, so only name hosts you trust with it.

## Limits

- The file can be 30,000 bytes, and you can have 20 plugins.
- A call may work for 200 ms, not counting waits for `ctx.fetch`, and use 16 MB of memory.
- All your plugins together get a quarter of a processor core.
- A plugin handles one message at a time. If it can't keep up, it misses messages, and Settings says so.
- A plugin that keeps failing is turned off. Settings shows the last error and its line.

It is plain JavaScript, with `JSON`, `Math`, `Date`, regular expressions and so on. There is no `import`, no timers, and nothing of a browser or Node, so no `fetch`, `document` or `process`. The clock is in UTC.
