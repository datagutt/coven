/** The distance in pixels from each pixel to the edge of what is painted: negative inside.
 *  Felzenszwalb and Huttenlocher's transform, once for the outside and once for the inside. */
export function field(c: HTMLCanvasElement): Float32Array {
  const w = c.width, h = c.height, a = c.getContext("2d")!.getImageData(0, 0, w, h).data, n = Math.max(w, h), big = 1e12
  const f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), d = new Float64Array(n)
  const line = (len: number) => {
    let k = 0; v[0] = 0; z[0] = -big; z[1] = big
    for (let q = 1; q < len; q++) {
      let s: number
      do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r) } while (s <= z[k] && --k > -1)
      k++; v[k] = q; z[k] = s; z[k + 1] = big
    }
    k = 0
    for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[q] = (q - r) * (q - r) + f[r] }
  }
  const both = (g: Float64Array) => {
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; line(h); for (let y = 0; y < h; y++) g[y * w + x] = d[y] }
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = g[y * w + x]; line(w); for (let x = 0; x < w; x++) g[y * w + x] = d[x] }
  }
  const out = new Float64Array(w * h), inn = new Float64Array(w * h)
  for (let i = 0; i < w * h; i++) {
    const on = a[i * 4 + 3] / 255
    out[i] = on > 0.5 ? 0 : on > 0.02 ? (0.5 - on) ** 2 : 1e9
    inn[i] = on < 0.5 ? 0 : on < 0.98 ? (on - 0.5) ** 2 : 1e9
  }
  both(out); both(inn)
  const r = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) r[i] = Math.sqrt(out[i]) - Math.sqrt(inn[i])
  return r
}
