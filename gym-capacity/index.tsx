// Build 1.3.5 | Posted 1:24 AM, Jan 2, 2027
import { Script, Widget } from "scripting"
import { refreshData } from "./load"
import { BUILD, sideText, timerText } from "./state"

async function main() {
  const sides = sideText(), bear = timerText("bear"), tap = timerText("card")
  const found = [sides && "WORDS AS PICTURES\n" + sides, tap && "CARD TAP, IN MILLISECONDS\n" + tap, bear && "BEAR TAP, IN MILLISECONDS\n" + bear].filter(Boolean)
  if (found.length) await Dialog.alert({ title: "Build " + BUILD, message: found.join("\n\n") })
  await refreshData().catch(() => false)
  Widget.reloadAll()
  await Widget.preview({ family: "systemMedium" })
  Script.exit()
}

void main()
