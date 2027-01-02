// Build 1.3.3 | Posted 12:59 AM, Jan 2, 2027
import { Script, Widget } from "scripting"
import { refreshData } from "./load"
import { BUILD, mergeText, timerText } from "./state"

async function main() {
  const merge = mergeText(), times = timerText()
  const found = [merge && "MERGED PICTURE\n" + merge, times && "BEAR TAP, IN MILLISECONDS\n" + times].filter(Boolean)
  if (found.length) await Dialog.alert({ title: "Build " + BUILD, message: found.join("\n\n") })
  await refreshData().catch(() => false)
  Widget.reloadAll()
  await Widget.preview({ family: "systemMedium" })
  Script.exit()
}

void main()
