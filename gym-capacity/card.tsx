import { Button, Canvas, Image, Rectangle, ZStack } from "scripting"
import { FlipIntent, RefreshIntent } from "./app_intents"
import { cardOf } from "./layout"
import { fileOf, sideOf } from "./lettering"
import type { Size } from "./state"

const NAVY = "#0B1E45", HALF = 0.3 // seconds for half a turn
const box = (width: number, height: number) => ({ width, height, alignment: "topLeading" as const })

// Puts a view at x, y without moving anything else
function At({ x, y, children }: { key?: string; x: number; y: number; children: any }) {
  return <ZStack alignment="topLeading" offset={{ x, y }}>{children}</ZStack>
}

type Props = { state: any; now: number; size: Size; width: number; height: number }

// Everything is ready before the card is shown, because a widget stops running right after
export async function prepareCard({ state, now, size, width, height }: Props) {
  const card = cardOf(state, now, size, width, height), sides: (string | null)[] = []
  for (const v of card.big ? [0] : [0, 1]) sides.push(await sideOf(card.pictures(v), card.words(v)))
  return <GymCard card={card} sides={sides} size={size} width={width} height={height} />
}

export function GymCard({ card, sides, size, width, height }: { card: any; sides: (string | null)[]; size: Size; width: number; height: number }) {
  const whole = box(width, height), bear = card.bear(card.view)

  // A turn has two halves. The side that was showing turns away, and then the other one turns in.
  // At a quarter turn a side is edge on and can't be seen, so the sides never cross.
  const turn = (v: 0 | 1, side: any) => {
    const front = card.view === v
    const spin = front ? Animation.easeOut(HALF).delay(HALF) : Animation.easeIn(HALF)
    return (
      <ZStack key={v ? "drake" : "gyms"} alignment="topLeading" animation={{ animation: spin, value: card.view }}>
        <ZStack key="turn" alignment="topLeading" rotation3DEffect={{ degrees: front ? 0 : v ? -90 : 90, axis: { x: 0, y: 1, z: 0 }, perspective: 0.35 }}>
          <ZStack key="swap" alignment="topLeading" animation={{ animation: Animation.linear(0.01).delay(HALF), value: card.view }}>
            <ZStack key="shown" alignment="topLeading" frame={whole} opacity={front ? 1 : 0}>{side}</ZStack>
          </ZStack>
        </ZStack>
      </ZStack>
    )
  }

  // A side is one picture with the bear on it
  const face = (v: 0 | 1) => {
    const paw = card.bear(v)
    return (
      <ZStack key="side" alignment="topLeading" frame={whole}>
        {sides[v]
          ? <Image key="picture" filePath={sides[v]!} resizable frame={{ width, height }} contentTransition="identity" widgetAccentedRenderingMode="fullColor" />
          : parts(v)}
        {size === "small" ? null : (
          <ZStack key="bear" alignment="topLeading" offset={{ x: paw.x, y: paw.y }}>
            <ZStack key="spin" animation={{ animation: Animation.easeOut(0.6), value: card.spin }}>
              <Image key="paw" filePath={fileOf("bear.png")} resizable frame={{ width: paw.w, height: paw.h }} rotationEffect={360 * card.spin} widgetAccentedRenderingMode="fullColor" />
            </ZStack>
          </ZStack>
        )}
      </ZStack>
    )
  }

  // Only if the one picture couldn't be made: background, dark layer and words on their own
  const parts = (v: 0 | 1) => (
    <ZStack key="parts" alignment="topLeading" frame={whole}>
      {card.pictures(v).map((p: any, i: number) => (
        <ZStack key={"part" + i} alignment="topLeading" offset={{ x: p.x, y: p.y }}>
          <Image filePath={fileOf(p.file)} resizable scaleToFill frame={{ width: p.w, height: p.h }} clipped widgetAccentedRenderingMode="fullColor" />
          {p.dark ? <Rectangle fill="rgba(0, 0, 0, 0.4)" frame={{ width: p.w, height: p.h }} /> : null}
        </ZStack>
      ))}
      <Canvas opaque={false} frame={{ width, height }} draw={card.words(v).draw} />
    </ZStack>
  )

  // The tap areas are clear and lie over the card, so a press has nothing to light up
  const tap = (w: number, h: number) => <Rectangle fill="rgba(0, 0, 0, 0.001)" frame={{ width: w, height: h }} contentShape="rect" />

  return (
    <ZStack alignment="topLeading" frame={whole} clipped widgetBackground={NAVY}>
      {card.big ? face(0) : turn(0, face(0))}
      {card.big ? null : turn(1, face(1))}
      {card.big ? null : (
        <Button key="flip" intent={FlipIntent({ size })} buttonStyle="plain" accessibilityLabel={card.label(card.view) + (card.view ? ". Show the gyms" : ". Show Drake Stadium")}>
          {tap(width, height)}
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
