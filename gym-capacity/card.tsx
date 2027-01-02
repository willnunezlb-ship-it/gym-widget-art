// Build 1.3.3 | Posted 12:59 AM, Jan 2, 2027
import { Button, Canvas, Image, Rectangle, Text, ZStack } from "scripting"
import { FlipIntent, RefreshIntent } from "./app_intents"
import { cardOf } from "./layout"
import { fileOf, sideOf } from "./lettering"
import { BUILD } from "./state"
import type { Size } from "./state"

const NAVY = "#0B1E45", SLIDE = 0.45 // seconds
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

  // A tap slides this side out of the top while the other one slides up from the bottom, both at once.
  // Both stay solid and edge to edge. iOS's own push also fades them, which dims them toward the navy behind.
  const slide = (v: 0 | 1) => card.view === v ? (
    <ZStack key={v ? "drake" : "gyms"} alignment="topLeading" frame={whole} transition={Transition.asymmetric(Transition.move("bottom"), Transition.move("top"))}>
      {face(v)}
    </ZStack>
  ) : null

  // A side is one picture with the bear on it
  const face = (v: 0 | 1) => {
    const paw = card.bear(v)
    return (
      <ZStack key="side" alignment="topLeading" frame={whole}>
        {sides[v]
          ? <Image key="picture" filePath={sides[v]!} resizable frame={{ width, height }} contentTransition="identity" widgetAccentedRenderingMode="desaturated" />
          : parts(v)}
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

  // Only if the one picture couldn't be made: background, dark layer and words on their own
  const parts = (v: 0 | 1) => (
    <ZStack key="parts" alignment="topLeading" frame={whole}>
      {card.pictures(v).map((p: any, i: number) => (
        <ZStack key={"part" + i} alignment="topLeading" offset={{ x: p.x, y: p.y }}>
          <Image filePath={fileOf(p.file)} resizable scaleToFill frame={{ width: p.w, height: p.h }} clipped widgetAccentedRenderingMode="desaturated" />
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
      {card.big ? face(0) : (
        <ZStack key="stage" alignment="topLeading" frame={whole} clipped animation={{ animation: Animation.smooth({ duration: SLIDE }), value: card.view }}>
          {slide(0)}
          {slide(1)}
        </ZStack>
      )}
      {/* Only while we're changing things: take this block out at the end */}
      <ZStack key="build" alignment="bottomTrailing" frame={{ width, height, alignment: "bottomTrailing" }} offset={{ x: -18, y: -5 }}>
        <Text font={9} fontWeight="bold" foregroundStyle="black" offset={{ x: 0.7, y: 0.7 }}>{BUILD}</Text>
        <Text font={9} fontWeight="bold" foregroundStyle="white">{BUILD}</Text>
      </ZStack>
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
