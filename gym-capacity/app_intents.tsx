// Build 1.3.5 | Posted 1:24 AM, Jan 2, 2027
import { AppIntentManager, AppIntentProtocol, Widget } from "scripting"
import { markTap, noteTap, readState, saveState, wantNumbers } from "./state"

export const FlipIntent = AppIntentManager.register({
  name: "GymFlipIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async ({ size }: { size: string }) => {
    const began = Date.now()
    const view = readState().view
    saveState({ view: { ...view, [size]: view[size] ? 0 : 1 } })
    markTap()
    // iOS redraws the tapped card by itself. Asking again would draw it twice, in the middle of the slide.
    noteTap("card", began)
  },
})

export const RefreshIntent = AppIntentManager.register({
  name: "GymRefreshIntent",
  protocol: AppIntentProtocol.AppIntent,
  perform: async () => {
    const began = Date.now()
    // Nothing slow here, because iOS waits for the end of this before it redraws
    saveState({ spin: (readState().spin ?? 0) + 1 })
    wantNumbers()
    Widget.reloadAll() // the second redraw is the one that loads the new numbers
    noteTap("bear", began)
  },
})
