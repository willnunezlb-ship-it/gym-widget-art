// Build 1.3.9 | Posted 1:58 AM, Jan 2, 2027
import { Script, Widget } from "scripting"
import { refreshData } from "./load"
import { BUILD, troubles } from "./state"

async function main() {
  const wrong = troubles()
  if (wrong) await Dialog.alert({ title: "Build " + BUILD, message: wrong })
  await refreshData().catch(() => false)
  Widget.reloadAll()
  await Widget.preview({ family: "systemMedium" })
  Script.exit()
}

void main()
