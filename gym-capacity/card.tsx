// Build 1.3.8 | Posted 1:56 AM, Jan 2, 2027
import { Button, Canvas, Image, Rectangle, SVG, Text, Toggle, ZStack } from "scripting"
import { FlipIntent, RefreshIntent } from "./app_intents"
import { cardOf } from "./layout"
import { fileOf, layersOf, saveSides } from "./lettering"
import type { Layer } from "./lettering"
import { BUILD, tapTime } from "./state"
import type { Size } from "./state"

const NAVY = "#0B1E45"
const box = (width: number, height: number) => ({ width, height, alignment: "topLeading" as const })

// Puts a view at x, y without moving anything else
function At({ x, y, children }: { key?: string; x: number; y: number; children: any }) {
  return <ZStack alignment="topLeading" offset={{ x, y }}>{children}</ZStack>
}

type Props = { state: any; now: number; size: Size; width: number; height: number; hurry: boolean }

// Everything is ready before the card is shown, because a widget stops running right after
// In a hurry (after a tap) it takes what is saved. Otherwise it first saves both sides for the next tap.
export function prepareCard({ state, now, size, width, height, hurry }: Props) {
  const card = cardOf(state, now, size, width, height)
  if (!hurry) saveSides((card.big ? [0] : [0, 1]).map(v => card.words(v)))
  const made = (card.big ? [0] : [0, 1]).map(v => layersOf(card.words(v))), ready = made.every(m => m.ready)
  const took = tapTime(), note = BUILD + (took == null ? "" : " \u00b7 " + took + " ms") + (ready ? "" : " \u00b7 not saved")
  return { ready, view: <GymCard card={card} note={note} layers={made.map(m => m.layers)} size={size} width={width} height={height} /> }
}

export function GymCard({ card, note, layers, size, width, height }: { card: any; note: string; layers: (Layer[] | null)[]; size: Size; width: number; height: number }) {
  const whole = box(width, height), bear = card.bear(card.view)

  // Both sides are always on the card: Drake below, the gyms on top. A clear on/off button lies over the gyms.
  // iOS shows its new state at once, before any of our code runs. On means filled, and the fill erases the gyms,
  // so Drake shows. The mask keeps the erasing inside the gyms' own layer. The fill has round ends, so it is made
  // wide enough for them to fall outside the card.
  const sides = () => (
    <ZStack key="sides" alignment="topLeading" frame={whole}>
      <ZStack key="drake" alignment="topLeading" frame={whole}>{face(1)}</ZStack>
      <ZStack key="gyms" alignment="center" frame={{ width, height }} mask={<Rectangle fill="black" frame={{ width, height }} />}>
        {face(0)}
        <Toggle key="flip" value={card.view === 1} intent={FlipIntent({ size })} toggleStyle="button" tint="black" blendMode="destinationOut"
          accessibilityLabel={card.label(card.view) + (card.view ? ". Show the gyms" : ". Show Drake Stadium")}>
          {tap(width + height + 60, height + 60)}
        </Toggle>
      </ZStack>
    </ZStack>
  )

  // A side is its background, the layers over it and the bear
  const face = (v: 0 | 1) => {
    const paw = card.bear(v)
    return (
      <ZStack key="side" alignment="topLeading" frame={whole}>
        {/* In the black and white look the backgrounds are see-through, so this keeps one side from showing through the other */}
        {card.big ? null : <Image key="base" filePath={fileOf("base.png")} resizable frame={{ width, height }} widgetAccentedRenderingMode="fullColor" />}
        {parts(v)}
        {lettersOf(v)}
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
      {(layers[v] ?? []).filter(l => l.name !== "words").map(layer)}
    </ZStack>
  )
  const lettersOf = (v: 0 | 1) => layers[v]
    ? <ZStack key="letters" alignment="topLeading" frame={whole}>{layers[v]!.filter(l => l.name === "words").map(layer)}</ZStack>
    : <Canvas key="letters" opaque={false} frame={{ width, height }} draw={card.words(v).draw} />

  // Clear, and in front of everything else in its button, so the whole area takes the tap
  const tap = (w: number, h: number) => <Rectangle fill="rgba(0, 0, 0, 0.001)" frame={{ width: w, height: h }} contentShape="rect" />

  return (
    <ZStack alignment="topLeading" frame={whole} clipped widgetBackground={NAVY}>
      {card.big ? face(0) : sides()}
      {/* Only while we're changing things: take this block out at the end */}
      <ZStack key="build" alignment="bottomTrailing" frame={{ width, height, alignment: "bottomTrailing" }} offset={{ x: -18, y: -5 }}>
        <Text font={9} fontWeight="bold" foregroundStyle="black" offset={{ x: 0.7, y: 0.7 }}>{note}</Text>
        <Text font={9} fontWeight="bold" foregroundStyle="white">{note}</Text>
      </ZStack>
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
