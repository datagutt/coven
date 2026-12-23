<!-- Posted on 23 December 2026: https://github.com/anomalyco/blood/issues/2078#issuecomment-8008755271 -->
macOS and Linux have the same 256-image limit: [`metal_mac.m`](https://github.com/anomalyco/blood/blob/c129ae7f724cff0fcc7a04fc38dae4ba36fc6593/pkg/ui/mac/metal_mac.m#L95) and [`wgpu_linux.c`](https://github.com/anomalyco/blood/blob/c129ae7f724cff0fcc7a04fc38dae4ba36fc6593/pkg/ui/linux/wgpu_linux.c#L53). Could a fix cover all three?

I hit it on macOS with blood 0.0.20, in a chat window with 200 animated emotes and one image per animation frame. The limit was hard to spot. `Window.upload_image` returned `ImageId.none()`, so the emotes were laid out at the right size but drawn blank, with no error. I couldn't find the limit in the `ui` README or in the docs for `upload_image`.

Keeping one image per emote and calling `replace_image` when its frame changes works well: about 195 animated emotes on screen at 120 fps. That still leaves emotes, badges and avatars sharing 256 images.

Whatever the number ends up being, it would help to document it on `upload_image` and say that `none()` can mean the window is full.
