// Build 1.3.9 | Posted 1:58 AM, Jan 2, 2027
import { Path, Script, Widget } from "scripting"
import { pictureOf } from "./raster"
import type { Area, Order } from "./raster"
import { BUILD, noteSide } from "./state"

// The bars and the words of one side, as pictures. In the black and white look iOS paints anything drawn live white,
// even black, but a picture can keep its colors. They are made and saved ahead of time, so a tap only places them.
// If one isn't ready, the card gets it as SVG, which looks the same but takes Scripting longer.
export type Part = { file: string; dark: boolean; x: number; y: number; w: number; h: number }
export type Words = { key: string; width: number; height: number; draw: (ctx: any) => void; paint: (pen: any) => void }
export type Layer = Area & { name: Name; look: "fullColor" | "desaturated"; code?: string; file?: string }
export const fileOf = (name: string) => Script.directory + "/images/" + name

const FOLDER = Path.join(FileManager.appGroupDocumentsDirectory, "gym-capacity-words")
const SAVED = "gym.saved." + BUILD, MOST = 16 // sides to keep
const BUSY = "gym.saving." + BUILD + ".", REST = 30 * 60000 // after a failure, or if iOS stopped it midway
type Side = { key: string; layers: Layer[] }

const r2 = (v: number) => String(Math.round(v * 100) / 100)
function inkOf(color: string) { // "#fff" or "rgba(1,2,3,.4)"
  const [r, g, b, a = 1] = color.startsWith("#")
    ? (color.length === 4 ? [...color.slice(1)].map(c => c + c) : color.slice(1).match(/../g)!).map(c => parseInt(c, 16))
    : color.match(/[\d.]+/g)!.map(Number)
  return { color: [r, g, b], alpha: a }
}

// Takes the same orders as the pen over the canvas, and sorts them into three layers:
// under (dark bar tracks), bars (colored, so they go gray with the background), words
export const NAMES = ["under", "bars", "words"] as const, LOOKS = { under: "fullColor", bars: "desaturated", words: "fullColor" } as const
type Name = typeof NAMES[number]
function sorted(words: Words) {
  const fresh = () => ({ orders: [] as Order[], edge: [1e9, 1e9, -1e9, -1e9] }), all = { under: fresh(), bars: fresh(), words: fresh() }, at = { x: 0, y: 0, k: 1 }
  let box: number[] = []
  const reach = (name: Name, x: number, y: number, more: number) => { const e = all[name].edge; e[0] = Math.min(e[0], x - more); e[1] = Math.min(e[1], y - more); e[2] = Math.max(e[2], x + more); e[3] = Math.max(e[3], y + more) }
  const letters = (order: Order & { path: any }, more: number) => { all.words.orders.push(order); for (const [, ...n] of order.path.ops) for (let i = 0; i < n.length; i += 2) reach("words", n[i], n[i + 1], more) }
  const pen: any = {
    fillStyle: "#000", strokeStyle: "#000", lineWidth: 1, lineJoin: "round", save() {}, restore() {}, beginPath() {},
    translate(x: number, y: number) { at.x += x * at.k; at.y += y * at.k }, scale(k: number) { at.k *= k },
    roundRect(...n: number[]) { box = n },
    fill(path: any, rule?: string) {
      const ink = inkOf(pen.fillStyle)
      if (path) return letters({ kind: "fill", path, evenodd: rule === "evenodd", ...ink }, 0)
      const light = Math.max(...ink.color), name = light === Math.min(...ink.color) ? "words" : light < 60 ? "under" : "bars", [x, y, w, h] = box
      all[name].orders.push({ kind: "pill", box, ...ink }); reach(name, x, y, 0); reach(name, x + w, y + h, 0)
    },
    stroke(path: any) { letters({ kind: "stroke", path, width: pen.lineWidth, ...inkOf(pen.strokeStyle) }, pen.lineWidth / 2) },
    around(path: any, width: number) { letters({ kind: "around", path, width, color: [0, 0, 0], alpha: 1 }, width / 2) }, // outside the letters only, so see-through letters show the picture
  }
  words.paint(pen)
  return {
    at, layers: NAMES.filter(name => all[name].orders.length).map(name => {
      const [l, t, r, b] = all[name].edge, x = Math.max(0, Math.floor(at.x + l * at.k)), y = Math.max(0, Math.floor(at.y + t * at.k)) // whole points, so nothing blurs
      return { name, look: LOOKS[name], orders: all[name].orders, area: { x, y, w: Math.min(words.width, Math.ceil(at.x + r * at.k)) - x, h: Math.min(words.height, Math.ceil(at.y + b * at.k)) - y } }
    }),
  }
}

const SHORT: Record<string, string> = { moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" }
function svgOf(orders: Order[], at: { x: number; y: number; k: number }, { x, y, w, h }: Area) {
  const ink = (o: Order, as: string) => as + '="#' + o.color.map(v => v.toString(16).padStart(2, "0")).join("") + '"' + (o.alpha < 1 ? " " + as + '-opacity="' + o.alpha + '"' : "")
  const inside = orders.map((o, i) => {
    if (o.kind === "pill") { const [x, y, w, h, r] = o.box.map(r2); return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" ry="' + r + '" ' + ink(o, "fill") + "/>" }
    const d = o.path.ops.map(([k, ...n]: any[]) => SHORT[k] + n.map(r2).join(" ")).join("")
    if (o.kind === "fill") return '<path d="' + d + '" ' + ink(o, "fill") + (o.evenodd ? ' fill-rule="evenodd"' : "") + "/>"
    const line = '<path d="' + d + '" fill="none" ' + ink(o, "stroke") + ' stroke-width="' + o.width + '" stroke-linejoin="round"/>'
    return o.kind === "stroke" ? line : '<defs><clipPath id="c' + i + '"><path clip-rule="evenodd" d="M-600 -600L1800 -600L1800 1800L-600 1800Z' + d + '"/></clipPath></defs><g clip-path="url(#c' + i + ')">' + line + "</g>"
  }).join("")
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="' + [x, y, w, h].join(" ") + '"><g transform="translate(' + at.x + " " + at.y + ") scale(" + at.k + ')">' + inside + "</g></svg>"
}

const sides = () => Storage.get<Side[]>(SAVED) ?? [], where = () => String(Script.env) + " " + String(Widget.family)
const pathOf = (file: string) => Path.join(FOLDER, file)
function find(key: string) {
  const side = sides().find(s => s.key === key)
  return side && side.layers.every(l => FileManager.existsSync(pathOf(l.file!))) ? side.layers.map(l => ({ ...l, file: pathOf(l.file!) })) : null
}

// Gives the layers from back to front, or null if they can't be made. The card then draws the words live.
export function layersOf(words: Words): { layers: Layer[] | null; ready: boolean } {
  try {
    const saved = find(words.key)
    if (saved) return { layers: saved, ready: true }
    const { at, layers } = sorted(words)
    return { layers: layers.map(l => ({ ...l.area, name: l.name, look: l.look, code: svgOf(l.orders, at, l.area) })), ready: false }
  } catch (e) {
    noteSide(where() + " words", "failed, " + String(e))
    return { layers: null, ready: false }
  }
}

// Makes and saves what is missing. Only for a redraw that nobody waits for.
export function saveSides(all: Words[]) {
  const busy = BUSY + where()
  if (Date.now() - (Storage.get<number>(busy) ?? 0) < REST) return
  for (const words of all) {
    const began = Date.now()
    let step = "looking"
    try {
      if (find(words.key)) continue
      Storage.set(busy, began) // taken back at the end
      step = "drawing"; noteSide(where() + " saving", "started")
      const { at, layers } = sorted(words), pictures = layers.map(l => pictureOf(l.orders, at, l.area))
      step = "writing"
      if (!FileManager.existsSync(FOLDER)) FileManager.createDirectorySync(FOLDER, true)
      const side: Side = { key: words.key, layers: layers.map((l, i) => ({ ...l.area, name: l.name, look: l.look, file: nameOf(words.key) + "-" + i + ".png" })) }
      side.layers.forEach((l, i) => {
        FileManager.writeAsDataSync(pathOf(l.file!), Data.fromUint8Array(pictures[i])!)
        if (!FileManager.existsSync(pathOf(l.file!))) throw new Error("the file isn't there")
      })
      const next = [side, ...sides().filter(s => s.key !== side.key)], keep = next.slice(0, MOST), stay = new Set(keep.flatMap(s => s.layers.map(l => l.file)))
      Storage.set(SAVED, keep)
      for (const s of next.slice(MOST)) for (const l of s.layers) if (!stay.has(l.file) && FileManager.existsSync(pathOf(l.file!))) FileManager.removeSync(pathOf(l.file!))
      Storage.set(busy, 0)
      noteSide(where() + " saving", "worked, " + Math.round(pictures.reduce((n, p) => n + p.length, 0) / 1024) + " KB, " + (Date.now() - began) + " ms")
    } catch (e) {
      Storage.set(busy, Date.now())
      noteSide(where() + " saving", "failed while " + step + ", " + String(e))
      return
    }
  }
}

function nameOf(text: string) {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36)
}
