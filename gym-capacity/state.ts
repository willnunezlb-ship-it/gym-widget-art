// Build 1.3.1 | Posted 8:27 PM, Jan 1, 2027
// What the phone remembers between two drawings. Small on purpose: a tap loads this.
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
