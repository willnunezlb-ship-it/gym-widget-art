// Test 1 | Posted 2:07 AM, Jan 2, 2027
import { Image, Rectangle, Script, SVG, Text, Toggle, VStack, HStack, Widget, ZStack } from "scripting"
import { CellIntent } from "./app_intents"

// Ten small cards, each with side 2 below and side 1 on top. A clear on/off button lies over side 1, and its fill
// erases what is under it. Every button starts ON, so a cell that works shows a clean 2 without any tap.
// The cells differ only in how side 1 and its button are held together.
const file = (name: string) => Script.directory + "/images/" + name

function main() {
  const { width, height } = Widget.displaySize, gap = 6, w = Math.floor((width - 3 * gap) / 2), h = Math.floor((height - 6 * gap) / 5)
  const off = Storage.get<Record<string, boolean>>("test.off") ?? {}, frame = { width: w, height: h }
  const pic = (name: string, look: "fullColor" | "desaturated") => <Image filePath={file(name)} resizable frame={frame} widgetAccentedRenderingMode={look} />
  const solid = () => <Rectangle fill="black" frame={frame} />
  const svg = (n: number) => <SVG code={'<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '"><rect width="' + w + '" height="' + h + '" fill="#141414"/><circle cx="' + w / 2 + '" cy="' + h / 2 + '" r="' + (n === 1 ? h / 3 : h / 6) + '" fill="#ffffff" stroke="#000000" stroke-width="3"/></svg>'} resizable frame={frame} widgetAccentedRenderingMode="fullColor" />

  // What a side is made of
  const like = (n: number) => <ZStack frame={frame}>{pic("base.png", "fullColor")}{pic("back" + n + ".jpg", "desaturated")}{pic("black.png", "fullColor")}{pic("words" + n + ".png", "fullColor")}</ZStack>
  const grays = (n: number) => <ZStack frame={frame}>{pic("back" + n + ".jpg", "desaturated")}{pic("words" + n + ".png", "desaturated")}</ZStack>
  const whole = (n: number) => pic("whole" + n + ".png", "fullColor")

  const cell = (name: string, side: (n: number) => any, hold: any, each?: any) => (
    <ZStack frame={frame} clipped>
      {side(2)}
      <ZStack frame={frame} {...hold}>
        {each ? <ZStack frame={frame} {...each}>{side(1)}</ZStack> : side(1)}
        <Toggle value={!off[name]} intent={CellIntent({ cell: name })} toggleStyle="button" buttonBorderShape={{ roundedRectangleRadius: 1 }} tint="black" blendMode="destinationOut">
          <Rectangle fill="rgba(0, 0, 0, 0.001)" frame={frame} contentShape="rect" />
        </Toggle>
      </ZStack>
      <Text font={13} fontWeight="bold" foregroundStyle="white" offset={{ x: -w / 2 + 12, y: -h / 2 + 11 }}>{name}</Text>
    </ZStack>
  )
  const mask = () => ({ mask: solid() })
  const rows = [
    [cell("A", like, mask()), cell("B", grays, mask())],
    [cell("C", whole, mask()), cell("D", svg, mask())],
    [cell("E", like, mask(), mask()), cell("F", like, { opacity: 0.99 })],
    [cell("G", like, { saturation: 0.99 }), cell("H", like, mask(), { saturation: 0.99 })],
    [cell("I", like, { blur: 0.01 }), cell("J", like, { compositingGroup: true, drawingGroup: true })],
  ]
  Widget.present(
    <VStack spacing={gap} frame={{ width, height }} widgetBackground="#141414">
      {rows.map(row => <HStack spacing={gap}>{row}</HStack>)}
    </VStack>, { policy: "after", date: new Date(Date.now() + 3600000) })
}

main()
