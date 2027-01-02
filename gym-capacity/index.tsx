// Build 1.3.2 | Posted 12:29 AM, Jan 2, 2027
import { Script, Widget } from "scripting"
import { refreshData } from "./load"
import { timerText } from "./state"

async function main() {
  const times = timerText()
  if (times) await Dialog.alert({ title: "Bear tap, in milliseconds", message: times })
  await refreshData().catch(() => false)
  Widget.reloadAll()
  await Widget.preview({ family: "systemMedium" })
  Script.exit()
}

void main()
