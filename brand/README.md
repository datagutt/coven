# Coven's name and pictures

The cat, the icon, the emotes and the name **are not under the MIT licence**. [LICENSE](LICENSE) says what you may do with them. In short: use them in Coven and to talk about Coven, but not in a fork you publish.

- `emotes/` has 25 emotes and 11 badges (`badge-…`), 128 pixels high. `hatOn` goes on top of the emote before it.
- `draw.mjs` draws them all. Change a drawing there and run `node brand/draw.mjs`.

## Publishing a fork?

Please do, under a name of your own. Replace:

- `brand/`
- `client/icon.svg`, and `extension/icons`, which are made from it
- the drawings and the name in `server/pages.blood`, the pages the server shows in a browser
- the name in `client/package.blood`, and the name and `id` in `tools/bundle.sh`
- the name where the app and the server show it: search for `Coven` in `client/` and `server/`
- `site/`, or leave it out
