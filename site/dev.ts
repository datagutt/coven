// Serves out/ on PORT (5177), and builds again and reloads the page when something changes.
import { watch } from "node:fs"

const port = Number(process.env.PORT ?? 5177)
const open = new Set<ReadableStreamDefaultController<string>>()
const make = async () => {
  const p = Bun.spawn(["bun", "build.ts", "--dev"], { stdout: "inherit", stderr: "inherit" })
  if ((await p.exited) === 0) for (const c of open) try { c.enqueue("data: changed\n\n") } catch { open.delete(c) }
}
await make()
let soon: Timer | undefined
const again = () => { clearTimeout(soon); soon = setTimeout(make, 80) }
for (const path of ["src", "index.html", "fonts", "public"]) watch(path, { recursive: true }, again)
Bun.serve({
  port, hostname: "127.0.0.1", idleTimeout: 0,
  async fetch(q) {
    const { pathname } = new URL(q.url)
    if (pathname === "/changes") {
      let mine: ReadableStreamDefaultController<string>
      return new Response(new ReadableStream<string>({ start(c) { mine = c; open.add(c); c.enqueue(": hello\n\n") }, cancel() { open.delete(mine) } }), { headers: { "content-type": "text/event-stream" } })
    }
    const file = Bun.file("out" + (pathname.endsWith("/") ? pathname + "index.html" : pathname.replaceAll("..", "")))
    return (await file.exists()) ? new Response(file, { headers: { "cache-control": "no-store" } }) : new Response("Not here", { status: 404 })
  },
})
console.log(`http://localhost:${port}`)
