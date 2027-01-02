// Build 1.3.6 | Posted 1:37 AM, Jan 2, 2027
// Turns the orders of lettering.tsx into a finished PNG, in plain code, because Scripting can't make pictures
// inside a widget. This is the slow part, so it only ever runs ahead of time, never on a tap.
export type Order =
  | { kind: "fill"; path: any; evenodd: boolean; color: number[]; alpha: number }
  | { kind: "stroke"; path: any; width: number; color: number[]; alpha: number }
  | { kind: "around"; path: any; width: number; color: number[]; alpha: number }
  | { kind: "pill"; box: number[]; color: number[]; alpha: number }
export type Area = { x: number; y: number; w: number; h: number }
type Place = { x: number; y: number; k: number }
type Line = [number, number, number, number]
type Cover = { l: number; t: number; w: number; h: number; c: Float32Array }
const SCALE = 3, FINE = 6 // pixels in a point, and looks at each row of pixels

function linesOf(path: any, at: Place, area: Area): Line[] { // curves become short lines, in pixels
  const X = (v: number) => (at.x + v * at.k - area.x) * SCALE, Y = (v: number) => (at.y + v * at.k - area.y) * SCALE, out: Line[] = []
  let x = 0, y = 0, sx = 0, sy = 0
  const to = (a: number, b: number) => { if (a !== x || b !== y) out.push([x, y, a, b]); x = a; y = b }
  for (const [k, ...n] of path.ops) {
    if (k === "moveTo") { x = sx = X(n[0]); y = sy = Y(n[1]) }
    else if (k === "lineTo") to(X(n[0]), Y(n[1]))
    else if (k === "closePath") to(sx, sy)
    else {
      const p = [x, y]; for (let i = 0; i < n.length; i += 2) p.push(X(n[i]), Y(n[i + 1]))
      const e = p.length - 2, size = Math.abs(p[2] - p[0]) + Math.abs(p[3] - p[1]) + Math.abs(p[e] - p[e - 2]) + Math.abs(p[e + 1] - p[e - 1]), many = Math.max(2, Math.min(10, Math.ceil(Math.sqrt(size) * 1.1)))
      for (let i = 1; i <= many; i++) {
        const t = i / many, u = 1 - t
        if (e === 4) to(u * u * p[0] + 2 * u * t * p[2] + t * t * p[4], u * u * p[1] + 2 * u * t * p[3] + t * t * p[5])
        else to(u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6], u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7])
      }
    }
  }
  return out
}
function room(lines: Line[], more: number, W: number, H: number): Cover {
  let l = 1e9, t = 1e9, r = -1e9, b = -1e9
  for (const [a, c, d, e] of lines) { l = Math.min(l, a, d); r = Math.max(r, a, d); t = Math.min(t, c, e); b = Math.max(b, c, e) }
  l = Math.max(0, Math.floor(l - more)); t = Math.max(0, Math.floor(t - more)); r = Math.min(W, Math.ceil(r + more)); b = Math.min(H, Math.ceil(b + more))
  const w = Math.max(0, r - l), h = Math.max(0, b - t)
  return { l, t, w, h, c: new Float32Array(w * h) }
}
function inside(lines: Line[], evenodd: boolean, o: Cover) { // how much of each pixel lies inside the letters
  const rows: number[][] = Array.from({ length: o.h * FINE }, () => [])
  for (const [x0, y0, x1, y1] of lines) {
    if (y0 === y1) continue
    const way = y1 > y0 ? 1 : -1, a = way > 0 ? y0 : y1, b = way > 0 ? y1 : y0, slope = (x1 - x0) / (y1 - y0)
    const from = Math.max(0, Math.ceil((a - o.t) * FINE - 0.5)), to = Math.min(rows.length, Math.ceil((b - o.t) * FINE - 0.5))
    for (let i = from; i < to; i++) rows[i].push(x0 + (o.t + (i + 0.5) / FINE - y0) * slope - o.l, way)
  }
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i], n = r.length / 2
    if (!n) continue
    const order = Array.from({ length: n }, (_, j) => j).sort((p, q) => r[2 * p] - r[2 * q]), base = Math.floor(i / FINE) * o.w
    let wind = 0, start = 0
    for (const j of order) {
      const was = evenodd ? wind & 1 : wind
      wind += r[2 * j + 1]
      const now = evenodd ? wind & 1 : wind
      if (!was && now) start = r[2 * j]
      else if (was && !now) {
        const a = Math.max(0, start), b = Math.min(o.w, r[2 * j])
        for (let x = Math.floor(a); x < b; x++) o.c[base + x] += (Math.min(b, x + 1) - Math.max(a, x)) / FINE
      }
    }
  }
}
function near(lines: Line[], half: number, o: Cover) { // a round line of this width along the letters' edges
  for (const [x0, y0, x1, y1] of lines) {
    const dx = x1 - x0, dy = y1 - y0, len = dx * dx + dy * dy || 1, reach = half + 1
    const l = Math.max(0, Math.floor(Math.min(x0, x1) - reach) - o.l), r = Math.min(o.w, Math.ceil(Math.max(x0, x1) + reach) - o.l)
    const t = Math.max(0, Math.floor(Math.min(y0, y1) - reach) - o.t), b = Math.min(o.h, Math.ceil(Math.max(y0, y1) + reach) - o.t)
    for (let y = t; y < b; y++) for (let x = l; x < r; x++) {
      const i = y * o.w + x
      if (o.c[i] >= 1) continue
      const px = x + o.l + 0.5 - x0, py = y + o.t + 0.5 - y0, u = Math.max(0, Math.min(1, (px * dx + py * dy) / len)), ex = px - u * dx, ey = py - u * dy
      const c = half + 0.5 - Math.sqrt(ex * ex + ey * ey)
      if (c > o.c[i]) o.c[i] = c > 1 ? 1 : c
    }
  }
}
function pill([x, y, w, h, r]: number[], at: Place, area: Area, W: number, H: number): Cover {
  const k = at.k * SCALE, l = (at.x + x * at.k - area.x) * SCALE, t = (at.y + y * at.k - area.y) * SCALE, cx = l + w * k / 2, cy = t + h * k / 2
  const o = room([[l, t, l + w * k, t + h * k]], 1, W, H)
  for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
    const qx = Math.abs(i + o.l + 0.5 - cx) - w * k / 2 + r * k, qy = Math.abs(j + o.t + 0.5 - cy) - h * k / 2 + r * k
    const d = Math.sqrt(Math.max(qx, 0) ** 2 + Math.max(qy, 0) ** 2) + Math.min(Math.max(qx, qy), 0) - r * k
    o.c[j * o.w + i] = Math.max(0, Math.min(1, 0.5 - d))
  }
  return o
}

let table: Uint32Array | null = null
function png(px: Uint8Array, W: number, H: number, each: number): Uint8Array { // stored as it is, without squeezing it
  table ??= Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
  const row = W * each + 1, raw = row * H, blocks = Math.ceil(raw / 65535), body = 2 + raw + blocks * 5 + 4, out = new Uint8Array(8 + 25 + 12 + body + 12)
  let o = 0
  const u32 = (v: number) => { out[o++] = v >>> 24; out[o++] = v >>> 16; out[o++] = v >>> 8; out[o++] = v }
  const chunk = (name: string, size: number, fill: () => void) => {
    u32(size); const from = o
    for (const c of name) out[o++] = c.charCodeAt(0)
    fill()
    let c = 0xffffffff; for (let i = from; i < o; i++) c = table![(c ^ out[i]) & 255] ^ (c >>> 8)
    u32((c ^ 0xffffffff) >>> 0)
  }
  for (const b of [137, 80, 78, 71, 13, 10, 26, 10]) out[o++] = b
  chunk("IHDR", 13, () => { u32(W); u32(H); out[o++] = 8; out[o++] = each === 2 ? 4 : 6; o += 3 })
  chunk("IDAT", body, () => {
    out[o++] = 0x78; out[o++] = 0x01
    let a = 1, b = 0, left = 0
    for (let i = 0; i < raw; i++) {
      if (!left) { left = Math.min(65535, raw - i); out[o++] = i + left === raw ? 1 : 0; out[o++] = left; out[o++] = left >> 8; out[o++] = ~left; out[o++] = ~left >> 8 }
      const line = Math.floor(i / row), v = i % row ? px[i - line - 1] : 0
      out[o++] = v; left--
      a += v; if (a >= 65521) a -= 65521
      b += a; if (b >= 65521) b -= 65521
    }
    out[o++] = b >> 8; out[o++] = b; out[o++] = a >> 8; out[o++] = a
  })
  chunk("IEND", 0, () => {})
  return out
}

export function pictureOf(orders: Order[], at: Place, area: Area): Uint8Array {
  const W = area.w * SCALE, H = area.h * SCALE, each = orders.every(o => o.color[0] === o.color[1] && o.color[1] === o.color[2]) ? 2 : 4, px = new Uint8Array(W * H * each)
  const lay = (o: Cover, color: number[], alpha: number, hole?: Float32Array) => {
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
      const i = y * o.w + x, a = Math.min(1, o.c[i]) * (hole ? 1 - Math.min(1, hole[i]) : 1) * alpha
      if (a < 0.002) continue
      const p = ((y + o.t) * W + x + o.l) * each, last = p + each - 1, under = px[last] / 255 * (1 - a), all = a + under
      for (let j = 0; j < each - 1; j++) px[p + j] = Math.round((color[j] * a + px[p + j] * under) / all)
      px[last] = Math.round(all * 255)
    }
  }
  for (const order of orders) {
    if (order.kind === "pill") { lay(pill(order.box, at, area, W, H), order.color, order.alpha); continue }
    const lines = linesOf(order.path, at, area)
    if (!lines.length) continue
    if (order.kind === "fill") { const o = room(lines, 1, W, H); inside(lines, order.evenodd, o); lay(o, order.color, order.alpha); continue }
    const half = order.width * at.k * SCALE / 2, o = room(lines, half + 1, W, H)
    near(lines, half, o)
    let hole: Float32Array | undefined
    if (order.kind === "around") { const q = { ...o, c: new Float32Array(o.w * o.h) }; inside(lines, true, q); hole = q.c }
    lay(o, order.color, order.alpha, hole)
  }
  return png(px, W, H, each)
}
