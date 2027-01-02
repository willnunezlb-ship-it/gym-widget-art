// Build 1.3.5 | Posted 1:24 AM, Jan 2, 2027
// What the phone remembers between two drawings. Small on purpose: a tap loads this.
export const BUILD = "1.3.5" // the same number as in script.json
export type Size = "small" | "medium" | "large"
type State = { counts: any[] | null; hours: Record<string, string> | null; down: Record<string, boolean>; view: Record<string, number>; spin: number }

const KEY = "gym.state", LOADED = "gym.loaded", TAPPED = "gym.tapped", WANTED = "gym.wanted", FRESH = 4 * 60000

export function readState(): State {
  return { counts: null, hours: null, down: {}, view: { small: 0, medium: 0 }, spin: 0, ...(Storage.get<Partial<State>>(KEY) ?? {}) }
}
export function saveState(part: Partial<State>) { Storage.set(KEY, { ...readState(), ...part }) }
export function markTap() { Storage.set(TAPPED, Date.now()) }
export function markLoaded() { Storage.set(LOADED, Date.now()) }
export function justTapped() { const t = Date.now() - (Storage.get<number>(TAPPED) ?? 0); return t >= 0 && t < 10000 }
export function isStale() { const t = Date.now() - (Storage.get<number>(LOADED) ?? 0); return t < 0 || t > FRESH }

// iOS redraws only after a tap's own work is done, so a bear tap just leaves a note here.
// Each size answers it with a quick redraw for the spin. The redraw after that loads the new numbers, once.
type Wanted = { at: number; seen: string[]; tried: boolean }
const wanted = () => {
  const w = Storage.get<Wanted>(WANTED), age = Date.now() - (w?.at ?? 0)
  return w && age >= 0 && age < 5 * 60000 ? w : null
}
export function wantNumbers() { Storage.set(WANTED, { at: Date.now(), seen: [], tried: false }) }
export function nextStep(size: string): "spin" | "load" | "wait" | "none" {
  const w = wanted()
  if (!w || w.tried) return "none"
  if (!w.seen.includes(size)) { Storage.set(WANTED, { ...w, seen: [...w.seen, size] }); return "spin" }
  const tap = Storage.get<number>(TAPPED) ?? 0
  if (tap > w.at && Date.now() - tap < 3000) return "wait" // the card was flipped meanwhile: that comes first
  Storage.set(WANTED, { ...w, tried: true })
  return "load"
}

// The stopwatch for both taps. It only writes down times, and index.tsx shows them.
const BOOT = Date.now() // this file loads first, before the drawing code
const TIMER = "gym.timer." + BUILD + ".", SHOWN = 3
const FAMILIES: Record<string, string> = { systemSmall: "Small", systemMedium: "Medium", systemLarge: "Large" }
export type Tapped = "bear" | "card"
type Tap = { began: number; done: number }
type Draw = { boot: number; began: number; ready: number }
function add(key: string, entry: Tap | Draw) { Storage.set(key, [entry, ...(Storage.get<any[]>(key) ?? [])].slice(0, 12)) }
export function noteTap(what: Tapped, began: number) { try { add(TIMER + what, { began, done: Date.now() }) } catch {} }
export function noteDraw(what: Tapped, family: string, began: number) { try { add(TIMER + what + "." + family, { boot: BOOT, began, ready: Date.now() }) } catch {} }
export function timerText(what: Tapped): string | null {
  const taps = Storage.get<Tap[]>(TIMER + what) ?? [], lines: string[] = []
  taps.slice(0, SHOWN).forEach((t, i) => {
    const until = i ? taps[i - 1].began : Infinity
    for (const family in FAMILIES) { // the first redraw after the tap is the one that it waited for
      const d = (Storage.get<Draw[]>(TIMER + what + "." + family) ?? []).filter(d => d.ready >= t.began && d.ready < until && d.ready - t.began < 10000).pop()
      if (d) lines.push(FAMILIES[family] + " " + (i + 1) + ": wait " + (d.boot - t.done) + ", load " + (d.began - d.boot) + ", draw " + (d.ready - d.began) + ", total " + (d.ready - t.began))
    }
  })
  return lines.length ? lines.join("\n") : null
}

// How writing the words as pictures last went, for each place and size
const SIDES = "gym.sides." + BUILD
export function noteSide(where: string, text: string) { try { Storage.set(SIDES, { ...(Storage.get<Record<string, string>>(SIDES) ?? {}), [where]: text }) } catch {} }
export function sideText(): string | null {
  const all = Object.entries(Storage.get<Record<string, string>>(SIDES) ?? {})
  return all.length ? all.map(([where, text]) => where + ": " + text).join("\n") : null
}
