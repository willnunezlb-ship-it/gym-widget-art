// Test 2 | Posted 2:31 AM, Jan 2, 2027
import { EnvironmentValuesReader, HStack, Image, Rectangle, Script, Text, Toggle, VStack, Widget, ZStack } from "scripting"
import { CellIntent } from "./app_intents"

// Seven ways, one on each row. The left card's switch starts ON and should show a clean 2.
// The right card is the same with its switch OFF and should show a clean 1.
// One group keeps the erasing away from side 2, the other (a tiny color filter) makes iOS treat all of side 1 as one picture.
const file = (name: string) => Script.directory + "/images/" + name

function main() {
  const { width, height } = Widget.displaySize, gap = 5, rows = 7
  const w = Math.floor((width - 3 * gap) / 2), h = Math.floor((height - (rows + 1) * gap) / rows), frame = { width: w, height: h }
  const flipped = Storage.get<Record<string, boolean>>("test2.flipped") ?? {}
  const pic = (name: string) => <Image filePath={file(name)} resizable frame={frame} widgetAccentedRenderingMode="fullColor" />
  const gray = (n: number) => pic("whole" + n + ".png")
  const byMode = (n: number) => ( // gray picture in the gray look, color picture in the color look
    <EnvironmentValuesReader keys={["widgetRenderingMode"]}>
      {(env: any) => pic((env.widgetRenderingMode === "accented" ? "whole" : "color") + n + ".png")}
    </EnvironmentValuesReader>
  )

  // The ways to hold side 1 and its switch together
  const both = { compositingGroup: true, drawingGroup: true } as any, one = { compositingGroup: true } as any, filter = { saturation: 0.99 }
  const filterIn = (x: any) => <ZStack frame={frame} {...both}><ZStack frame={frame} {...filter}>{x}</ZStack></ZStack>
  const filterOut = (x: any) => <ZStack frame={frame} {...filter}><ZStack frame={frame} {...both}>{x}</ZStack></ZStack>
  const filterInOne = (x: any) => <ZStack frame={frame} {...one}><ZStack frame={frame} {...filter}>{x}</ZStack></ZStack>

  // The ways to make the switch fully clear when it is off
  type Make = (name: string, on: boolean) => any
  const toggle = (name: string, on: boolean, more: any) => (
    <Toggle value={on} intent={CellIntent({ cell: name })} toggleStyle="button" buttonBorderShape={{ roundedRectangleRadius: 1 }} {...more}>
      <Rectangle fill="rgba(0, 0, 0, 0.001)" frame={frame} contentShape="rect" />
    </Toggle>
  )
  const erase = { tint: "black", blendMode: "destinationOut" }
  const asIs: Make = (name, on) => toggle(name, on, erase)
  const borderless: Make = (name, on) => toggle(name, on, { ...erase, buttonStyle: "borderless" })
  const plain: Make = (name, on) => toggle(name, on, { ...erase, buttonStyle: "plain" })
  const strict: Make = (name, on) => ( // brightness over black, pushed to all or nothing, then used as the eraser
    <ZStack frame={frame} blendMode="destinationOut">
      <ZStack frame={frame} luminanceToAlpha>
        <ZStack frame={frame} contrast={6}>
          {pic("solid.png")}
          {toggle(name, on, { tint: "white" })}
        </ZStack>
      </ZStack>
    </ZStack>
  )

  const card = (name: string, start: boolean, side: (n: number) => any, hold: (x: any) => any, make: Make) => (
    <ZStack frame={frame} clipped>
      {side(2)}
      {hold([side(1), make(name, flipped[name] ? !start : start)])}
      <Text font={11} fontWeight="bold" foregroundStyle="white" offset={{ x: -w / 2 + 20, y: -h / 2 + 9 }}>{name}</Text>
    </ZStack>
  )
  const row = (n: number, side: (n: number) => any, hold: (x: any) => any, make: Make) => (
    <HStack spacing={gap}>{card(n + " on", true, side, hold, make)}{card(n + " off", false, side, hold, make)}</HStack>
  )
  Widget.present(
    <VStack spacing={gap} frame={{ width, height }} widgetBackground="#141414">
      {row(1, gray, filterIn, asIs)}
      {row(2, gray, filterOut, asIs)}
      {row(3, gray, filterIn, borderless)}
      {row(4, gray, filterIn, plain)}
      {row(5, gray, filterIn, strict)}
      {row(6, gray, filterInOne, strict)}
      {row(7, byMode, filterOut, strict)}
    </VStack>, { policy: "after", date: new Date(Date.now() + 3600000) })
}

main()
