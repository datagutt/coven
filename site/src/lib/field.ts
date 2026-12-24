/** The distance in pixels from each pixel to the edge of what is painted: negative inside.
 *  Felzenszwalb and Huttenlocher's transform, once for the outside and once for the inside. */
export function field(c: HTMLCanvasElement): Float32Array {
  const w = c.width, h = c.height, a = c.getContext("2d")!.getImageData(0, 0, w, h).data, n = Math.max(w, h), big = 1e12, inf = 1e9
  const f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), d = new Float64Array(n)
  const line = (len: number) => {
    let k = 0; v[0] = 0; z[0] = -big; z[1] = big
    for (let q = 1; q < len; q++) {
      let s: number
      const fq = f[q] + q * q
      do { const r = v[k]; s = (fq - f[r] - r * r) / (2 * (q - r)) } while (s <= z[k] && --k > -1)
      k++; v[k] = q; z[k] = s; z[k + 1] = big
    }
    k = 0
    for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k], dr = q - r; d[q] = dr * dr + f[r] }
  }
  const both = (g: Float32Array) => {
    for (let x = 0; x < w; x++) {
      for (let y = 0, idx = x; y < h; y++, idx += w) f[y] = g[idx]
      line(h)
      for (let y = 0, idx = x; y < h; y++, idx += w) g[idx] = d[y]
    }
    for (let y = 0; y < h; y++) {
      const row = y * w
      for (let x = 0; x < w; x++) f[x] = g[row + x]
      line(w)
      for (let x = 0; x < w; x++) g[row + x] = d[x]
    }
  }
  const total = w * h, out = new Float32Array(total), inn = new Float32Array(total)
  for (let i = 0, p = 3; i < total; i++, p += 4) {
    const alpha = a[p]
    if (alpha === 0) { out[i] = inf; inn[i] = 0 }
    else if (alpha === 255) { out[i] = 0; inn[i] = inf }
    else {
      const on = alpha / 255
      out[i] = on > 0.5 ? 0 : on > 0.02 ? (0.5 - on) ** 2 : inf
      inn[i] = on < 0.5 ? 0 : on < 0.98 ? (on - 0.5) ** 2 : inf
    }
  }
  both(out); both(inn)
  for (let i = 0; i < total; i++) {
    const o = out[i], n2 = inn[i]
    out[i] = (o > 0 ? Math.sqrt(o) : 0) - (n2 > 0 ? Math.sqrt(n2) : 0)
  }
  return out
}
