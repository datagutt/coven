// Builds the page into out/: one script, one stylesheet, the fonts, and an index.html that already
// holds the whole page, so it can be read without the script.
import { cp, mkdir, rm } from "node:fs/promises"
import { renderToString } from "react-dom/server"
import { createElement } from "react"

const CSS = ["page", "hero", "night", "rain", "claws", "wardrobe", "spells", "door", "cellar", "stickers", "adopt"]

export async function build(dev = false) {
  await rm("out", { recursive: true, force: true })
  await mkdir("out", { recursive: true })
  await cp("fonts", "out/fonts", { recursive: true })
  await cp("public", "out", { recursive: true })
  await cp("../client/icon.svg", "out/icon.svg")
  const pkg = await Bun.file("../client/package.blood").text()
  const version = pkg.match(/^\s*version:\s*"([^"]+)"/m)?.[1] ?? "0.1.0"
  process.env.COVEN_VERSION = version
  const js = await Bun.build({ entrypoints: ["src/entry.tsx"], minify: !dev, target: "browser", define: { "process.env.NODE_ENV": dev ? '"development"' : '"production"', "process.env.COVEN_VERSION": JSON.stringify(version) } })
  if (!js.success) throw new AggregateError(js.logs, "the script doesn't build")
  const code = await js.outputs[0].text()
  const cssRaw = (await Promise.all(CSS.map((f) => Bun.file(`src/css/${f}.css`).text()))).join("\n")
  const css = dev ? cssRaw : cssRaw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\n+/g, "")
  const tag = (s: string) => Bun.hash(s).toString(36)
  const jsFile = `page.${tag(code)}.js`, cssFile = `page.${tag(css)}.css`
  await Bun.write(`out/${jsFile}`, code)
  await Bun.write(`out/${cssFile}`, css)
  // A fresh process when watching, or the old page would be rendered again.
  const { App } = await import("./src/App.tsx")
  const page = renderToString(createElement(App))
  const shell = await Bun.file("index.html").text()
  await Bun.write("out/index.html", shell.replace("page.css", cssFile).replace("page.js", jsFile).replace("<!--page-->", () => page) + (dev ? `<script>new EventSource("/changes").onmessage=()=>location.reload()</script>` : ""))
  return { js: Bun.gzipSync(Buffer.from(code)).length, css: Bun.gzipSync(Buffer.from(css)).length }
}

if (import.meta.main) {
  const size = await build(process.argv.includes("--dev"))
  console.log(`built out/ with ${Math.round(size.js / 1000)} kB of script and ${Math.round(size.css / 1000)} kB of style, compressed`)
}
