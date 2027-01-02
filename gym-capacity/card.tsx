// Build 1.3.7 | Posted 1:44 AM, Jan 2, 2027
import { Button, Canvas, Image, Rectangle, SVG, Text, ZStack } from "scripting"
import { FlipIntent, RefreshIntent } from "./app_intents"
import { cardOf } from "./layout"
import { fileOf, layersOf, saveSides } from "./lettering"
import type { Layer } from "./lettering"
import { BUILD, tapTime } from "./state"
import type { Size } from "./state"

const NAVY = "#0B1E45", SLIDE = 0.3 // seconds
const box = (width: number, height: number) => ({ width, height, alignment: "topLeading" as const })

// Puts a view at x, y without moving anything else
function At({ x, y, children }: { key?: string; x: number; y: number; children: any }) {
  return <ZStack alignment="topLeading" offset={{ x, y }}>{children}</ZStack>
}

type Props = { state: any; now: number; size: Size; width: number; height: number; hurry: boolean }

// Everything is ready before the card is shown, because a widget stops running right after
// In a hurry (after a tap) it takes what is saved. Otherwise it first saves both sides for the next tap.
export function prepareCard({ state, now, size, width, height, hurry }: Props) {
  const card = cardOf(state, now, size, width, height), v = card.big ? 0 : card.view
  if (!hurry) saveSides((card.big ? [0] : [0, 1]).map(v => card.words(v)))
  const { layers, ready } = layersOf(card.words(v))
  const took = tapTime(), note = BUILD + (took == null ? "" : " \u00b7 " + took + " ms") + (ready ? "" : " \u00b7 not saved")
  return { ready, view: <GymCard card={card} note={note} layers={layers} size={size} width={width} height={height} /> }
}

export function GymCard({ card, note, layers, size, width, height }: { card: any; note: string; layers: Layer[] | null; size: Size; width: number; height: number }) {
  const whole = box(width, height), bear = card.bear(card.view)

  // A tap slides this side out of the top while the other one slides up from the bottom, both at once.
  // Both stay solid and edge to edge. iOS's own push also fades them, which dims them toward the navy behind.
  // The words slide in the same way, but inside the button: iOS dims what a button holds while a finger is on it,
  // before any of our code runs. (Pictures in the desaturated look can't go there, because they break the button.)
  const slide = (v: 0 | 1, what: any) => card.view === v ? (
    <ZStack key={v ? "drake" : "gyms"} alignment="topLeading" frame={whole} transition={Transition.asymmetric(Transition.move("bottom"), Transition.move("top"))}>
      {what}
    </ZStack>
  ) : null
  const stage = (key: string, what: (v: 0 | 1) => any) => (
    <ZStack key={key} alignment="topLeading" frame={whole} clipped animation={{ animation: Animation.smooth({ duration: SLIDE }), value: card.view }}>
      {slide(0, what(0))}
      {slide(1, what(1))}
    </ZStack>
  )

  // A side is its background, the layers over it and the bear
  const face = (v: 0 | 1) => {
    const paw = card.bear(v)
    return (
      <ZStack key="side" alignment="topLeading" frame={whole}>
        {parts(v)}
        {card.big ? lettersOf(v) : null}
        {size === "small" ? null : (
          <ZStack key="bear" alignment="topLeading" offset={{ x: paw.x, y: paw.y }}>
            <ZStack key="spin" animation={{ animation: Animation.easeOut(0.6), value: card.spin }}>
              <Image key="paw" filePath={fileOf("bear.png")} resizable frame={{ width: paw.w, height: paw.h }} rotationEffect={360 * card.spin} widgetAccentedRenderingMode="desaturated" />
            </ZStack>
          </ZStack>
        )}
      </ZStack>
    )
  }

  const layer = (l: Layer) => (
    <ZStack key={l.name} alignment="topLeading" offset={{ x: l.x, y: l.y }}>
      {l.file
        ? <Image key="picture" filePath={l.file} resizable frame={{ width: l.w, height: l.h }} contentTransition="identity" widgetAccentedRenderingMode={l.look} />
        : <SVG key="picture" code={l.code!} resizable frame={{ width: l.w, height: l.h }} contentTransition="identity" widgetAccentedRenderingMode={l.look} />}
    </ZStack>
  )

  // The layers are pictures. Only if they couldn't be written are the words drawn live.
  const parts = (v: 0 | 1) => (
    <ZStack key="parts" alignment="topLeading" frame={whole}>
      {card.pictures(v).map((p: any, i: number) => (
        <ZStack key={"part" + i} alignment="topLeading" offset={{ x: p.x, y: p.y }}>
          <Image filePath={fileOf(p.file)} resizable scaleToFill frame={{ width: p.w, height: p.h }} clipped contentTransition="identity" widgetAccentedRenderingMode="desaturated" />
          {p.dark ? <Image filePath={fileOf("black.png")} resizable frame={{ width: p.w, height: p.h }} contentTransition="identity" widgetAccentedRenderingMode="fullColor" /> : null}
        </ZStack>
      ))}
      {(layers ?? []).filter(l => l.name !== "words").map(layer)}
    </ZStack>
  )
  const lettersOf = (v: 0 | 1) => layers
    ? <ZStack key="letters" alignment="topLeading" frame={whole}>{layers.filter(l => l.name === "words").map(layer)}</ZStack>
    : <Canvas key="letters" opaque={false} frame={{ width, height }} draw={card.words(v).draw} />

  // Clear, and in front of everything else in its button, so the whole area takes the tap
  const tap = (w: number, h: number) => <Rectangle fill="rgba(0, 0, 0, 0.001)" frame={{ width: w, height: h }} contentShape="rect" />

  return (
    <ZStack alignment="topLeading" frame={whole} clipped widgetBackground={NAVY}>
      {card.big ? face(0) : stage("stage", v => card.view === v ? face(v) : null)}
      {/* Only while we're changing things: take this block out at the end */}
      <ZStack key="build" alignment="bottomTrailing" frame={{ width, height, alignment: "bottomTrailing" }} offset={{ x: -18, y: -5 }}>
        <Text font={9} fontWeight="bold" foregroundStyle="black" offset={{ x: 0.7, y: 0.7 }}>{note}</Text>
        <Text font={9} fontWeight="bold" foregroundStyle="white">{note}</Text>
      </ZStack>
      {card.big ? null : (
        <Button key="flip" intent={FlipIntent({ size })} buttonStyle="plain" accessibilityLabel={card.label(card.view) + (card.view ? ". Show the gyms" : ". Show Drake Stadium")}>
          <ZStack alignment="topLeading" frame={whole}>
            {stage("letters", v => card.view === v ? lettersOf(v) : null)}
            {tap(width, height)}
          </ZStack>
        </Button>
      )}
      {size === "small" ? null : (
        <At key="refresh" x={width - 52} y={Math.max(0, bear.y - 10)}>
          <Button intent={RefreshIntent(undefined)} buttonStyle="plain" accessibilityLabel="Refresh">
            {tap(52, 44)}
          </Button>
        </At>
      )}
    </ZStack>
  )
}
