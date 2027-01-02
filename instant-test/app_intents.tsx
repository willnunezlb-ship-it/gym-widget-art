// Test 3 | Posted 2:37 AM, Jan 2, 2027
import { AppIntentManager, AppIntentProtocol } from "scripting"

export const SpinIntent = AppIntentManager.register({
  name: "InstantTestSpinIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async ({ cell }: { cell: string }) => {
    const spins = Storage.get<Record<string, number>>("test3.spins") ?? {}
    Storage.set("test3.spins", { ...spins, [cell]: (spins[cell] ?? 0) + 1 })
  },
})
