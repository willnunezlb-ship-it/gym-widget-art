// Build 1.3.3 | Posted 12:59 AM, Jan 2, 2027
import { Canvas, Image, ImageRenderer, Path, Rectangle, Script, Widget, ZStack } from "scripting"
import { BUILD, noteMerge } from "./state"

// One side of a card (background, dark layer and words) is made into one picture and kept.
// A tap then places that picture and draws nothing, and no part of a side can move without the rest.
const FOLDER = Path.join(FileManager.appGroupDocumentsDirectory, "gym-capacity-words")
const KEPT = "gym.words", MOST = 12, LIMIT = 2500
const FAILED = "gym.words.failed." + BUILD + ".", REST = 30 * 60000 // after a failure, no new try for half an hour, so taps stay quick

function nameOf(text: string) {
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36) + ".png"
}

export type Words = { key: string; width: number; height: number; draw: (ctx: any) => void }
export type Part = { file: string; dark: boolean; x: number; y: number; w: number; h: number }
export const fileOf = (name: string) => Script.directory + "/images/" + name

// Gives the picture's path, or null if it can't be made. The card then puts the parts together itself.
export async function sideOf(parts: Part[], words: Words): Promise<string | null> {
  const where = String(Script.env) + " " + String(Widget.family), failed = FAILED + where, began = Date.now()
  let step = "start"
  const side = parts.length > 1 ? "" : parts[0].file.startsWith("D") ? " Drake" : " gyms"
  const note = (text: string) => noteMerge(where + side, text + " (" + step + ", " + (Date.now() - began) + " ms)")
  try {
    const name = nameOf(JSON.stringify(parts) + words.key), path = Path.join(FOLDER, name)
    if (!FileManager.existsSync(path)) {
      if (Date.now() - (Storage.get<number>(failed) ?? 0) < REST) return null
      Storage.set(failed, began) // taken back below if it works. iOS may stop the widget before the end.
      step = "backgrounds"; note("started")
      const images = parts.map(p => UIImage.fromFile(fileOf(p.file)))
      if (images.some(i => !i)) throw new Error("a background is missing")
      step = "merging"; note("started")
      const frame = { width: words.width, height: words.height, alignment: "topLeading" as const }
      const made = ImageRenderer.toPNGData(
        <ZStack alignment="topLeading" frame={frame} clipped>
          {parts.map((p, i) => (
            <ZStack alignment="topLeading" offset={{ x: p.x, y: p.y }}>
              <Image image={images[i]!} resizable scaleToFill frame={{ width: p.w, height: p.h }} clipped />
              {p.dark ? <Rectangle fill="rgba(0, 0, 0, 0.4)" frame={{ width: p.w, height: p.h }} /> : null}
            </ZStack>
          ))}
          <Canvas opaque={false} frame={{ width: words.width, height: words.height }} draw={words.draw} />
        </ZStack>, { scale: 3, opaque: true })
      const data = await Promise.race([made, new Promise<"late">(done => setTimeout(() => done("late"), LIMIT))])
      if (data === "late") throw new Error("the picture took too long")
      if (!data) throw new Error("no picture came back")
      step = "saving"; note("started")
      if (!FileManager.existsSync(FOLDER)) FileManager.createDirectorySync(FOLDER, true)
      FileManager.writeAsDataSync(path, data)
      Storage.set(failed, 0)
      note("worked")
    } else note("used the saved one")
    keep(name)
    return path
  } catch (e) {
    Storage.set(failed, Date.now())
    note("failed, " + String(e))
    console.log("Side shown without its picture:", String(e))
    return null
  }
}

function keep(name: string) { // the newest pictures stay, older ones go
  const kept = Storage.get<string[]>(KEPT) ?? []
  if (kept[0] === name || kept[1] === name) return
  const next = [name, ...kept.filter(n => n !== name)]
  Storage.set(KEPT, next.slice(0, MOST))
  for (const old of next.slice(MOST)) {
    const path = Path.join(FOLDER, old)
    if (FileManager.existsSync(path)) FileManager.removeSync(path)
  }
}
