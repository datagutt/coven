# Coven's browser extension

It tells the Coven app on the same computer which Twitch, Kick or YouTube channel is in front, for the split *Watching*. The project's README says how to add it, and [store.md](store.md) has what the stores ask for.

- `background.js` looks at the tab in front and writes to Coven's program, which the browser starts ("native messaging").
- `channel.js` knows which addresses are channels.
- `youtube.js` runs on YouTube's pages and says whether a video is live, which the address doesn't.

There is nothing to build. `node --experimental-vm-modules --test tools/extension_test.mjs` tests it. `tools/chrome_test.mjs` tries it in a real Chrome without a window, and `tools/host_test.mjs` tests the program it talks to. `tools/release/extension.sh DIR` packs it.

## Its id

Coven's program lets in one extension only, by its id. In Chrome and those like it, the id follows from `key` in `manifest.json`, a public key. This is how it was made:

```sh
openssl genrsa -out coven-extension-key.pem 2048
openssl rsa -in coven-extension-key.pem -pubout -outform DER | base64          # `key`
openssl rsa -in coven-extension-key.pem -pubout -outform DER | shasum -a 256 | cut -c1-32 | tr 0-9a-f a-p   # the id
```

The first file is private and isn't here: whoever has it could make an extension that Coven takes for this one. In Firefox the id is the one under `browser_specific_settings`. Both ids are in `client/browsers.blood` too, and the test above compares them.
