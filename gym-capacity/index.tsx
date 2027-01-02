// Build 1.3.1 | Posted 8:27 PM, Jan 1, 2027
import { Script, Widget } from "scripting"
import { refreshData } from "./load"

async function main() {
  await refreshData().catch(() => false)
  Widget.reloadAll()
  await Widget.preview({ family: "systemMedium" })
  Script.exit()
}

void main()
