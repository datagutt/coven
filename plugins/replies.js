// Answers !name in chat with something you wrote before. /replies hours We are live at 8 keeps one,
// /replies hours forgets it and /replies lists them. Tab completes !names while you write.
export const spec = {
  name: "Replies",
  about: "Answers !names in chat with what you wrote for them",
  rights: ["messages", "write", "store", "complete"],
  commands: { replies: "keeps, forgets or lists answers, such as /replies hours We are live at 8" },
};

// The same answer isn't given again for this long.
const PAUSE = 30_000;

export async function run(ctx) {
  const kept = ctx.store.replies ??= {};
  if (ctx.command) return ctx.answer(change(kept, ctx.command.text));
  if (ctx.writing) return ctx.suggest(Object.keys(kept).map(name => `!${name}`).filter(name => name.startsWith(ctx.writing.word)));

  const name = ctx.message?.text.match(/^!(\w+)/)?.[1].toLowerCase();
  const reply = Object.hasOwn(kept, name ?? "") && kept[name];
  if (!reply || Date.now() - reply.said < PAUSE) return;
  reply.said = Date.now();
  ctx.say(reply.text);
}

function change(kept, typed) {
  const [, name, text] = typed.toLowerCase().match(/^!?(\w+)/) ? typed.match(/^!?(\w+)\s*(.*)$/) : [];
  if (!name) return Object.keys(kept).map(name => `!${name}`).join(" ") || "None yet. Write /replies hours We are live at 8";
  const key = name.toLowerCase();
  if (!text) return delete kept[key], `!${key} is forgotten.`;
  kept[key] = { text, said: 0 };
  return `!${key} is kept.`;
}
