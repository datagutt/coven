<!-- Posted on 23 December 2026: https://github.com/anomalyco/blood/issues/2878 -->
# [image] Read animated WebP one frame at a time, like GIF

**Problem**

`image.decode` returns only the first frame of an animated WebP, and I couldn't find a way to read the rest. The README lists this: [first frame of an animation](https://github.com/anomalyco/blood/blob/2b87e4d1ee58d46424631edb22c2005f991ab845/pkg/image/README.md?plain=1#L26).

I'm building a chat client. The emotes on 7TV are animated WebP, AVIF or GIF. GIF works well through `gif_open` and `gif_next`, but its transparency is on or off, so soft edges look rough on a dark background.

With blood 0.0.20 on macOS arm64, using the same emote in both formats:

```sh
curl -o a.webp https://cdn.7tv.app/emote/01FKXHN0JR0008TM5NY9QEGD84/2x.webp
curl -o a.gif https://cdn.7tv.app/emote/01FKXHN0JR0008TM5NY9QEGD84/2x.gif
```

```blood
let r = image.gif_open(gif, image.Caps.default())?
while image.gif_next(gif, mut r)? is .Some(_) { n += 1 }   // 10 frames
let one = image.decode(webp, image.Caps.default())?        // one 64x64 image
```

The WebP file has 10 `ANMF` chunks.

**Proposed behavior**

A reader with the same shape as the GIF one:

```blood
let r = image.webp_open(bytes, image.Caps.default())?
while image.webp_next(bytes, mut r)? is .Some(frame) {
    // r.frame is the composed canvas, frame.delay_ms its duration
}
```

It would apply each frame's offset, blending and disposal, and give the loop count from `ANIM`. `image.decode` could keep returning the first frame.

**Alternatives**

Using the GIF version, or converting WebP to GIF, which loses partial transparency and is limited to 256 colors a frame. Linking libwebp also works but needs native code.
