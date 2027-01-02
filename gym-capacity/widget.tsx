// Build 1.3.6 | Posted 1:37 AM, Jan 2, 2027
import { HStack, Spacer, Text, VStack, Widget } from "scripting"
import { prepareCard } from "./card"
import { cardOf } from "./layout"
import { nextChange, refreshData } from "./load"
import { isStale, justTapped, nextStep, noteDraw, readState } from "./state"
import type { Size } from "./state"

const SIZES: Record<string, Size> = {
  systemSmall: "small", systemMedium: "medium", systemLarge: "large", systemExtraLarge: "large", systemExtraLargePortrait: "large",
}

function LockScreen({ state, now }: { state: any; now: number }) {
  const { gyms, drake } = cardOf(state, now, "small", 162, 162)
  if (Widget.family === "accessoryInline") return <Text>{"JWC " + gyms[0].text + ", BFIT " + gyms[1].text}</Text>
  if (Widget.family === "accessoryCircular") return <VStack spacing={0}><Text font={11}>JWC</Text><Text font={15} fontWeight="bold" minScaleFactor={0.6} lineLimit={1}>{gyms[0].text}</Text></VStack>
  return <VStack spacing={0}>{[...gyms, { name: "Drake", text: drake }].map((g: any) => <HStack><Text font={15} fontWeight="semibold">{g.name}</Text><Spacer /><Text font={15} fontWeight="semibold">{g.text}</Text></HStack>)}</VStack>
}

async function main() {
  const began = Date.now()
  // A tap only has to redraw. Everything else gets new counts and hours first.
  const size = SIZES[Widget.family], step = nextStep(Widget.family)
  if (step === "load" || (step === "none" && !justTapped() && isStale())) await refreshData().catch(() => false)
  const now = Date.now(), state = readState(), { width, height } = Widget.displaySize
  const soon = step === "spin" || step === "wait" // the new numbers are still to come
  const hurry = soon || (step === "none" && justTapped())
  const { view, ready } = size ? prepareCard({ state, now, size, width, height, hurry }) : { view: <LockScreen state={state} now={now} />, ready: true }
  if (step === "spin") noteDraw("bear", Widget.family, began)
  else if (justTapped()) noteDraw("card", Widget.family, began)
  Widget.present(view, {
    policy: "after", date: new Date(soon ? now + 2000 : hurry && !ready ? now + 11000 : nextChange(state, now)),
  })
}

void main()
