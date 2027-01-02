// Build 1.3.4 | Posted 1:16 AM, Jan 2, 2027
import { Script, Widget } from "scripting"
import { refreshData } from "./load"
import { BUILD, sideText, timerText } from "./state"

async function main() {
  const sides = sideText(), times = timerText()
  const found = [sides && "WORDS AS PICTURES\n" + sides, times && "BEAR TAP, IN MILLISECONDS\n" + times].filter(Boolean)
  if (found.length) await Dialog.alert({ title: "Build " + BUILD, message: found.join("\n\n") })
  await refreshData().catch(() => false)
  Widget.reloadAll()
  await Widget.preview({ family: "systemMedium" })
  Script.exit()
}

void main()
