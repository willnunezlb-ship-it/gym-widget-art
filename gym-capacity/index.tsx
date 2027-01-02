import { Script, Widget } from "scripting"
import { refreshData } from "./load"

async function main() {
  await refreshData().catch(() => false)
  Widget.reloadAll()
  await Widget.preview({ family: "systemMedium" })
  Script.exit()
}

void main()
