import { Button, Canvas, Image, Rectangle, Script, ZStack } from "scripting"
import { FlipIntent, RefreshIntent } from "./app_intents"
import { cardOf } from "./layout"
import { pictureOf } from "./lettering"
import type { Size } from "./state"

const NAVY = "#0B1E45", HALF = 0.25 // seconds for half a turn
const picture = (file: string) => Script.directory + "/images/" + file
const box = (width: number, height: number) => ({ width, height, alignment: "topLeading" as const })

// Puts a view at x, y without moving anything else
function At({ x, y, children }: { key?: string; x: number; y: number; children: any }) {
  return <ZStack alignment="topLeading" offset={{ x, y }}>{children}</ZStack>
}

type Props = { state: any; now: number; size: Size; width: number; height: number }

// Everything is ready before the card is shown, because a widget stops running right after
export async function prepareCard({ state, now, size, width, height }: Props) {
  const card = cardOf(state, now, size, width, height), words: (string | null)[] = []
  for (const v of card.big ? [0] : [0, 1]) words.push(await pictureOf(card.words(v)))
  return <GymCard card={card} words={words} size={size} width={width} height={height} />
}

export function GymCard({ card, words, size, width, height }: { card: any; words: (string | null)[]; size: Size; width: number; height: number }) {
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

  // From top to bottom: bear, words, dark layer, picture
  const face = (v: 0 | 1) => {
    const pictures = card.pictures(v), paw = card.bear(v)
    return (
        <ZStack key="side" alignment="topLeading" frame={whole}>
          {pictures.map((p: any, i: number) => (
            <At key={"picture" + i} x={p.x} y={p.y}>
              <Image filePath={picture(p.file)} resizable scaleToFill frame={{ width: p.w, height: p.h }} clipped widgetAccentedRenderingMode="fullColor" />
            </At>
          ))}
          {pictures.map((p: any, i: number) => p.dark ? (
            <At key={"dark" + i} x={p.x} y={p.y}>
              <Rectangle fill="rgba(0, 0, 0, 0.4)" frame={{ width: p.w, height: p.h }} />
            </At>
          ) : null)}
          {words[v]
            ? <Image key="words" filePath={words[v]!} resizable frame={{ width, height }} widgetAccentedRenderingMode="fullColor" />
            : <Canvas key="words" opaque={false} frame={{ width, height }} draw={card.words(v).draw} />}
          {size === "small" ? null : (
            <At key="bear" x={paw.x} y={paw.y}>
              <ZStack key="spin" animation={{ animation: Animation.smooth({ duration: 0.8 }), value: card.spin }}>
                <Image filePath={picture("bear.png")} resizable frame={{ width: paw.w, height: paw.h }} rotationEffect={360 * card.spin} widgetAccentedRenderingMode="fullColor" />
              </ZStack>
            </At>
          )}
        </ZStack>
    )
  }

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
