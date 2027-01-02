// Build 1.3.8 | Posted 1:56 AM, Jan 2, 2027
import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"
import { markTap, noteTap, readState, saveState, wantNumbers } from "./state"

export const FlipIntent = AppIntentManager.register({
  name: "GymFlipIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async ({ size }: { size: string }) => {
    noteTap()
    const view = readState().view
    saveState({ view: { ...view, [size]: view[size] ? 0 : 1 } })
    markTap()
    // iOS redraws the tapped card by itself, so there is no need to ask.
  },
})

export const RefreshIntent = AppIntentManager.register({
  name: "GymRefreshIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async () => {
    noteTap()
    // Nothing slow here, because iOS waits for the end of this before it redraws
    saveState({ spin: (readState().spin ?? 0) + 1 })
    wantNumbers()
    Widget.reloadAll() // the second redraw is the one that loads the new numbers
  },
})
