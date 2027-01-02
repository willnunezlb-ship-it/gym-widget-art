// Test 3 | Posted 2:37 AM, Jan 2, 2027
import { Script, Widget } from "scripting"

async function main() {
  Widget.reloadAll()
  await Widget.preview({ family: "systemLarge" })
  Script.exit()
}

void main()
