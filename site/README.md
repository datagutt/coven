# coven.im

The website. Its texts and drawings are not under the MIT licence, see [brand](../brand/README.md). It is one page, made with React and built with Bun into plain files, so it can be read without the script.

```sh
bun install
bun run dev      # http://localhost:5177, reloads when you save
bun run check    # types
bun run build    # writes out/
```

- `src/sections/` has one file for each part of the page, from top to bottom as in `src/App.tsx`. Each has a stylesheet of the same name in `src/css/`.
- `src/lib/secrets.ts` lists the hidden things. What a visitor finds stays in their browser.
- Fonts are in `fonts/` with their licences. The page asks no other site for anything, and `vercel.json` forbids it.
- With "reduce motion" on, nothing moves by itself.

## Putting it online

It is on Vercel, in LEKANGER SOLUTIONS, as the project `coven`, which is connected to the repository on GitHub. A push to `main` puts it on coven.im. Other branches get a preview.

The project's root directory is set to `site`. The build also reads the icon from `client/`.
