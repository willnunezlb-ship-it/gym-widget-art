// Build 1.3.4 | Posted 1:16 AM, Jan 2, 2027
import { Script, Widget } from "scripting"
import { noteSide } from "./state"

// The dark layer, the bars and the words of one side, written as SVG pictures.
// In the black and white look iOS paints anything drawn live white, even black, but a picture can keep its colors.
// (ImageRenderer would have merged all of it into one picture, but Scripting doesn't have it inside a widget.)
export type Part = { file: string; dark: boolean; x: number; y: number; w: number; h: number }
export type Words = { width: number; height: number; draw: (ctx: any) => void; paint: (pen: any) => void }
export type Layer = { code: string; look: "fullColor" | "desaturated" }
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
// under (dark layer and dark bar tracks), bars (colored, so they go gray with the background), words
function svgPen() {
  const out = { under: "", bars: "", words: "" }, SHORT: Record<string, string> = { moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" }
  const d = (P: any) => P.ops.map(([k, ...n]: any[]) => SHORT[k] + n.map(r2).join(" ")).join("")
  let box: number[] | null = null, clips = 0
  const paint = (c: string) => { const i = inkOf(c); return 'fill="' + i.fill + '"' + (i.a < 1 ? ' fill-opacity="' + i.a + '"' : "") }
  const pen: any = {
    fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, lineJoin: "round", moved: "",
    save() {}, restore() {}, beginPath() { box = null },
    translate(x: number, y: number) { pen.moved += "translate(" + x + " " + y + ") " }, scale(x: number, y: number) { pen.moved += "scale(" + x + " " + y + ") " },
    roundRect(...n: number[]) { box = n },
    fill(P: any, rule?: string) {
      if (P) { out.words += '<path d="' + d(P) + '" ' + paint(pen.fillStyle) + (rule ? ' fill-rule="' + rule + '"' : "") + "/>"; return }
      const [x, y, w, h, r] = box!, i = inkOf(pen.fillStyle), light = Math.max(i.r, i.g, i.b), plain = light === Math.min(i.r, i.g, i.b)
      out[plain ? "words" : light < 60 ? "under" : "bars"] += '<rect x="' + r2(x) + '" y="' + r2(y) + '" width="' + r2(w) + '" height="' + r2(h) + '" rx="' + r2(r) + '" ry="' + r2(r) + '" ' + paint(pen.fillStyle) + "/>"
    },
    stroke(P: any) { out.words += '<path d="' + d(P) + '" fill="none" stroke="' + inkOf(pen.strokeStyle).fill + '" stroke-width="' + pen.lineWidth + '" stroke-linejoin="round"/>' },
    around(P: any, width: number) { // an outline outside the letters only, so see-through letters show the picture
      const id = "c" + clips++
      out.words += '<defs><clipPath id="' + id + '"><path clip-rule="evenodd" d="M-600 -600L1800 -600L1800 1800L-600 1800Z' + d(P) + '"/></clipPath></defs>'
        + '<g clip-path="url(#' + id + ')"><path d="' + d(P) + '" fill="none" stroke="#000000" stroke-width="' + width + '" stroke-linejoin="round"/></g>'
    },
  }
  return { pen, out }
}

// Gives the layers from back to front, or null if they can't be written. The card then draws them live.
export function layersOf(parts: Part[], words: Words): Layer[] | null {
  const where = String(Script.env) + " " + String(Widget.family) + (parts.length > 1 ? "" : parts[0].file.startsWith("D") ? " Drake" : " gyms"), began = Date.now()
  try {
    const { pen, out } = svgPen(), { width, height } = words
    words.paint(pen)
    const svg = (inside: string) => '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + " " + height + '">' + inside + "</svg>"
    const placed = (s: string) => s && '<g transform="' + pen.moved.trim() + '">' + s + "</g>"
    const dark = parts.filter(p => p.dark).map(p => '<rect x="' + r2(p.x) + '" y="' + r2(p.y) + '" width="' + r2(p.w) + '" height="' + r2(p.h) + '" fill="#000000" fill-opacity="0.4"/>').join("")
    const layers = ([[dark + placed(out.under), "fullColor"], [placed(out.bars), "desaturated"], [placed(out.words), "fullColor"]] as [string, Layer["look"]][])
      .filter(([inside]) => inside).map(([inside, look]) => ({ code: svg(inside), look }))
    noteSide(where, "written, " + layers.length + " layers, " + Math.round(layers.reduce((n, l) => n + l.code.length, 0) / 1024) + " KB, " + (Date.now() - began) + " ms")
    return layers
  } catch (e) {
    noteSide(where, "failed, " + String(e))
    return null
  }
}
