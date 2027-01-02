import { Canvas, ImageRenderer, Path } from "scripting"

// The words of a card, drawn once and kept as a picture. A tap then places the picture and draws nothing.
const FOLDER = Path.join(FileManager.appGroupDocumentsDirectory, "gym-capacity-words")
const KEPT = "gym.words", MOST = 12, LIMIT = 2500
const FAILED = "gym.words.failed", REST = 30 * 60000 // after a failure, no new try for half an hour, so taps stay quick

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

// Gives the picture's path, or null if it can't be made. The card then draws the words itself.
export async function pictureOf(words: Words): Promise<string | null> {
  try {
    const name = nameOf(words.key), path = Path.join(FOLDER, name)
    if (!FileManager.existsSync(path)) {
      if (Date.now() - (Storage.get<number>(FAILED) ?? 0) < REST) return null
      const made = ImageRenderer.toPNGData(<Canvas opaque={false} frame={{ width: words.width, height: words.height }} draw={words.draw} />, { scale: 3 })
      const data = await Promise.race([made, new Promise<null>(done => setTimeout(() => done(null), LIMIT))])
      if (!data) throw new Error("the picture took too long")
      if (!FileManager.existsSync(FOLDER)) FileManager.createDirectorySync(FOLDER, true)
      FileManager.writeAsDataSync(path, data)
    }
    keep(name)
    return path
  } catch (e) {
    Storage.set(FAILED, Date.now())
    console.log("Words drawn without a picture:", String(e))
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
