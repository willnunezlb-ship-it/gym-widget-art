// Test 2 | Posted 2:31 AM, Jan 2, 2027
import { AppIntentManager, AppIntentProtocol } from "scripting"

export const CellIntent = AppIntentManager.register({
  name: "InstantTestCellIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async ({ cell }: { cell: string }) => {
    const off = Storage.get<Record<string, boolean>>("test2.flipped") ?? {}
    Storage.set("test2.flipped", { ...off, [cell]: !off[cell] })
  },
})
