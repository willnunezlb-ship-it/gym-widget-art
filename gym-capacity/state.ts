// Build 1.3.8 | Posted 1:56 AM, Jan 2, 2027
// What the phone remembers between two drawings. Small on purpose: a tap loads this.
export const BUILD = "1.3.8" // the same number as in script.json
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

// How long the last tap took, from its first line of code to the new card. The card shows it while we're changing things.
const TAP = "gym.tap.began", TIME = "gym.tap.time"
export function noteTap() { Storage.set(TAP, Date.now()) }
export function tapTime(): number | null {
  const began = Storage.get<number>(TAP) ?? 0, old = Storage.get<{ began: number; took: number }>(TIME), took = Date.now() - began
  if (old?.began === began || took < 0 || took > 10000) return old?.took ?? null // only the first redraw after a tap counts
  Storage.set(TIME, { began, took })
  return took
}

// How writing the words as pictures last went, for each place and size
const SIDES = "gym.sides." + BUILD
export function noteSide(where: string, text: string) { try { Storage.set(SIDES, { ...(Storage.get<Record<string, string>>(SIDES) ?? {}), [where]: text }) } catch {} }
export function troubles(): string | null { // only what went wrong
  const all = Object.entries(Storage.get<Record<string, string>>(SIDES) ?? {}).filter(([, text]) => !text.startsWith("worked"))
  return all.length ? all.map(([where, text]) => where + ": " + text).join("\n") : null
}
