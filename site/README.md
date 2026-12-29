# coven.im

The website. Its texts and drawings are not under the MIT licence, see [brand](../brand/README.md). It is one page, written in Blood with [blood-web](https://github.com/anomalyco/blood-web) and built into plain files. Everything on it can be read before the script has come.

```sh
site/build.sh                          # writes site/out
blood test site/page
```

The build needs LLD 23 for WebAssembly. It uses `BLOOD_WASM_LD` or an installed `wasm-ld` when that is new enough, and otherwise fetches one into `target/`. To look at the result, serve `site/out` with any web server for files. It can't be opened as a file, because it asks for `/assets`.

- `page/` is what the page looks like and does. The same code draws the page when it is built and moves it in the browser, as one WebAssembly file. Each part has a file here and a stylesheet of the same name in `css/`.
- `build/` puts the parts in order and writes the files.
- `page/kit.blood` holds what the parts share. They are separate islands and can't call each other. A part that wants a sound, a secret or cats from the sky sends a broadcast, and `page/familiar.blood` does it.
- `page/glyphs.blood` is made by `tools/site/glyphs.py` from the fonts. Run it again when a heading needs a new letter.
- `vendor/blood-web/` is blood-web's own script, from the commit that the package files name. Replace both together.
- Fonts are in `fonts/` with their licences. The page asks no other site for anything, and `vercel.json` forbids it.
- With "reduce motion" on, nothing moves by itself.

## Putting it online

It is on Vercel, in LEKANGER SOLUTIONS, as the project `coven`, which is connected to the repository on GitHub. A push to `main` puts it on coven.im. Other branches get a preview.

The project's root directory is set to `site`. The build also reads files outside of it, so *Include files outside the root directory* must stay on.
