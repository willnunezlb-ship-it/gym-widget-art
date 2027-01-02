// Test 1 | Posted 2:07 AM, Jan 2, 2027
import { AppIntentManager, AppIntentProtocol } from "scripting"

export const CellIntent = AppIntentManager.register({
  name: "InstantTestCellIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async ({ cell }: { cell: string }) => {
    const off = Storage.get<Record<string, boolean>>("test.off") ?? {}
    Storage.set("test.off", { ...off, [cell]: !off[cell] })
  },
})
