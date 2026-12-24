// Adds a command: /dice throws one die, /dice 3d20 throws three with twenty sides.
export const spec = {
  name: "Dice",
  about: "Throws dice",
  commands: { dice: "throws dice, such as 2d6" },
};

export async function run(ctx) {
  const [, count, sides] = ctx.command.text.match(/^(\d*)d(\d+)$/) ?? [null, 1, 6];
  if (count > 20 || sides < 2 || sides > 1000) return ctx.answer("Throw up to 20 dice of 2 to 1000 sides, such as /dice 2d6");
  const throws = Array.from({ length: count || 1 }, () => 1 + Math.floor(Math.random() * sides));
  const sum = throws.reduce((a, b) => a + b, 0);
  ctx.answer(throws.length > 1 ? `${throws.join(" + ")} = ${sum}` : `${sum}`);
}
