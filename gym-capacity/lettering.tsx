// Build 1.3.5 | Posted 1:24 AM, Jan 2, 2027
import { Script, Widget } from "scripting"
import { noteSide } from "./state"

// The bars and the words of one side, written as SVG pictures. Each is cut to what it shows, because
// Scripting turns them into images on every tap. The dark layer is a ready image, black.png.
// In the black and white look iOS paints anything drawn live white, even black, but a picture can keep its colors.
// (ImageRenderer would have merged all of it into one picture, but Scripting doesn't have it inside a widget.)
export type Part = { file: string; dark: boolean; x: number; y: number; w: number; h: number }
export type Words = { width: number; height: number; draw: (ctx: any) => void; paint: (pen: any) => void }
export type Layer = { code: string; look: "fullColor" | "desaturated"; x: number; y: number; w: number; h: number }
export const fileOf = (name: string) => Script.directory + "/images/" + name

const r2 = (v: number) => String(Math.round(v * 100) / 100)
function inkOf(color: string) { // "#fff" or "rgba(1,2,3,.4)", as SVG wants it
  const n = color.startsWith("#")
    ? (color.length === 4 ? [...color.slice(1)].map(c => c + c) : color.slice(1).match(/../g)!).map(c => parseInt(c, 16))
    : color.match(/[\d.]+/g)!.map(Number)
  const [r, g, b, a = 1] = n
  return { r, g, b, fill: "#" + [r, g, b].map(v => v.toString(16).padStart(2, "0")).join(""), a }
}

// Takes the same orders as the pen over the canvas, and sorts what it writes into three layers:
// under (dark bar tracks), bars (colored, so they go gray with the background), words
function svgPen() {
  const out = { under: "", bars: "", words: "" }, SHORT: Record<string, string> = { moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" }
  const edge = { under: [1e9, 1e9, -1e9, -1e9], bars: [1e9, 1e9, -1e9, -1e9], words: [1e9, 1e9, -1e9, -1e9] }, at = { x: 0, y: 0, k: 1 }
  const reach = (name: keyof typeof edge, x: number, y: number, more = 0) => { const e = edge[name]; e[0] = Math.min(e[0], x - more); e[1] = Math.min(e[1], y - more); e[2] = Math.max(e[2], x + more); e[3] = Math.max(e[3], y + more) }
  const reachP = (P: any, more: number) => { for (const [, ...n] of P.ops) for (let i = 0; i < n.length; i += 2) reach("words", n[i], n[i + 1], more) }
  const d = (P: any) => P.ops.map(([k, ...n]: any[]) => SHORT[k] + n.map(r2).join(" ")).join("")
  let box: number[] | null = null, clips = 0
  const paint = (c: string) => { const i = inkOf(c); return 'fill="' + i.fill + '"' + (i.a < 1 ? ' fill-opacity="' + i.a + '"' : "") }
  const pen: any = {
    fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, lineJoin: "round",
    save() {}, restore() {}, beginPath() { box = null },
    translate(x: number, y: number) { at.x += x * at.k; at.y += y * at.k }, scale(k: number) { at.k *= k },
    roundRect(...n: number[]) { box = n },
    fill(P: any, rule?: string) {
      if (P) { reachP(P, 0); out.words += '<path d="' + d(P) + '" ' + paint(pen.fillStyle) + (rule ? ' fill-rule="' + rule + '"' : "") + "/>"; return }
      const [x, y, w, h, r] = box!, i = inkOf(pen.fillStyle), light = Math.max(i.r, i.g, i.b), plain = light === Math.min(i.r, i.g, i.b)
      const name = plain ? "words" : light < 60 ? "under" : "bars"
      reach(name, x, y); reach(name, x + w, y + h)
      out[name] += '<rect x="' + r2(x) + '" y="' + r2(y) + '" width="' + r2(w) + '" height="' + r2(h) + '" rx="' + r2(r) + '" ry="' + r2(r) + '" ' + paint(pen.fillStyle) + "/>"
    },
    stroke(P: any) { reachP(P, pen.lineWidth / 2); out.words += '<path d="' + d(P) + '" fill="none" stroke="' + inkOf(pen.strokeStyle).fill + '" stroke-width="' + pen.lineWidth + '" stroke-linejoin="round"/>' },
    around(P: any, width: number) { // an outline outside the letters only, so see-through letters show the picture
      const id = "c" + clips++
      reachP(P, width / 2)
      out.words += '<defs><clipPath id="' + id + '"><path clip-rule="evenodd" d="M-600 -600L1800 -600L1800 1800L-600 1800Z' + d(P) + '"/></clipPath></defs>'
        + '<g clip-path="url(#' + id + ')"><path d="' + d(P) + '" fill="none" stroke="#000000" stroke-width="' + width + '" stroke-linejoin="round"/></g>'
    },
  }
  return { pen, out, edge, at }
}

// Gives the layers from back to front, or null if they can't be written. The card then draws them live.
export function layersOf(parts: Part[], words: Words): Layer[] | null {
  const where = String(Script.env) + " " + String(Widget.family) + (parts.length > 1 ? "" : parts[0].file.startsWith("D") ? " Drake" : " gyms"), began = Date.now()
  try {
    const { pen, out, edge, at } = svgPen(), looks: Record<string, Layer["look"]> = { under: "fullColor", bars: "desaturated", words: "fullColor" }
    words.paint(pen)
    const layers = (["under", "bars", "words"] as const).filter(name => out[name]).map((name): Layer => {
      const [l, t, r, b] = edge[name], x = Math.max(0, Math.floor(at.x + l * at.k)), y = Math.max(0, Math.floor(at.y + t * at.k)) // whole points, so nothing blurs
      const w = Math.min(words.width, Math.ceil(at.x + r * at.k)) - x, h = Math.min(words.height, Math.ceil(at.y + b * at.k)) - y
      return {
        x, y, w, h, look: looks[name],
        code: '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="' + [x, y, w, h].join(" ") + '"><g transform="translate(' + at.x + " " + at.y + ") scale(" + at.k + ')">' + out[name] + "</g></svg>",
      }
    })
    const share = Math.round(100 * layers.reduce((n, l) => n + l.w * l.h, 0) / (words.width * words.height))
    noteSide(where, "written, " + layers.length + " cut to " + share + "% of the card, " + Math.round(layers.reduce((n, l) => n + l.code.length, 0) / 1024) + " KB, " + (Date.now() - began) + " ms")
    return layers
  } catch (e) {
    noteSide(where, "failed, " + String(e))
    return null
  }
}
