// Test 3 | Posted 2:37 AM, Jan 2, 2027
import { Button, EnvironmentValuesReader, HStack, Image, Rectangle, Script, Text, Toggle, VStack, Widget, ZStack } from "scripting"
import { SpinIntent } from "./app_intents"

// Nine bears. In 1 to 7 and 9 two bears lie on each other: the one that shows is upright, the hidden one is already turned
// a little. A tap flips a clear on/off button, which iOS shows at once, so the turned bear appears right away. The redraw
// then turns it the rest of the way round, and the other one gets ready for the next tap.
// 8 is the way the real widget works now, to compare.
const file = (name: string) => Script.directory + "/images/" + name

function main() {
  const { width, height } = Widget.displaySize, gap = 6, side = 3
  const w = Math.floor((width - (side + 1) * gap) / side), h = Math.floor((height - (side + 1) * gap) / side), frame = { width: w, height: h }
  const size = Math.min(w, h) * 0.55, spins = Storage.get<Record<string, number>>("test3.spins") ?? {}
  const pic = (name: string) => <Image filePath={file(name)} resizable frame={frame} widgetAccentedRenderingMode="fullColor" />
  const clear = () => <Rectangle fill="rgba(0, 0, 0, 0.001)" frame={frame} contentShape="rect" />

  const bear = (name: string, angle: number, n: number) => (
    <ZStack frame={frame} animation={{ animation: Animation.easeOut(0.55), value: n }}>
      <Image filePath={file(name)} resizable frame={{ width: size, height: size * 184 / 192 }} rotationEffect={angle} widgetAccentedRenderingMode="fullColor" />
    </ZStack>
  )
  const grayBear = (angle: number, n: number) => bear("bear-gray.png", angle, n)
  const byMode = (angle: number, n: number) => (
    <EnvironmentValuesReader keys={["widgetRenderingMode"]}>
      {(env: any) => bear(env.widgetRenderingMode === "accented" ? "bear-gray.png" : "bear-color.png", angle, n)}
    </EnvironmentValuesReader>
  )

  const both = { compositingGroup: true, drawingGroup: true } as any, one = { compositingGroup: true } as any, filter = { saturation: 0.99 }
  const filterIn = (x: any) => <ZStack frame={frame} {...both}><ZStack frame={frame} {...filter}>{x}</ZStack></ZStack>
  const filterOut = (x: any) => <ZStack frame={frame} {...filter}><ZStack frame={frame} {...both}>{x}</ZStack></ZStack>
  const filterInOne = (x: any) => <ZStack frame={frame} {...one}><ZStack frame={frame} {...filter}>{x}</ZStack></ZStack>

  type Make = (name: string, on: boolean) => any
  const toggle = (name: string, on: boolean, more: any) => (
    <Toggle value={on} intent={SpinIntent({ cell: name })} toggleStyle="button" buttonBorderShape={{ roundedRectangleRadius: 1 }} {...more}>{clear()}</Toggle>
  )
  const erase = { tint: "black", blendMode: "destinationOut" }
  const asIs: Make = (name, on) => toggle(name, on, erase)
  const borderless: Make = (name, on) => toggle(name, on, { ...erase, buttonStyle: "borderless" })
  const plain: Make = (name, on) => toggle(name, on, { ...erase, buttonStyle: "plain" })
  const strict: Make = (name, on) => (
    <ZStack frame={frame} blendMode="destinationOut">
      <ZStack frame={frame} luminanceToAlpha>
        <ZStack frame={frame} contrast={6}>
          {pic("solid.png")}
          {toggle(name, on, { tint: "white" })}
        </ZStack>
      </ZStack>
    </ZStack>
  )

  const label = (name: string) => <Text font={12} fontWeight="bold" foregroundStyle="white" offset={{ x: -w / 2 + 11, y: -h / 2 + 11 }}>{name}</Text>
  const cell = (name: string, hold: (x: any) => any, make: Make, draw = grayBear, kick = 35) => {
    const n = spins[name] ?? 0, on = n % 2 === 1 // on shows the lower bear, off the upper one
    const angle = (shows: boolean) => 360 * n + (shows ? 0 : kick)
    return (
      <ZStack frame={frame} clipped>
        {pic("patch.png")}
        {draw(angle(on), n)}
        {hold([pic("patch.png"), draw(angle(!on), n), make(name, on)])}
        {label(name)}
      </ZStack>
    )
  }
  const now = (name: string) => {
    const n = spins[name] ?? 0
    return (
      <ZStack frame={frame} clipped>
        {pic("patch.png")}
        {grayBear(360 * n, n)}
        <Button intent={SpinIntent({ cell: name })} buttonStyle="plain">{clear()}</Button>
        {label(name)}
      </ZStack>
    )
  }
  const row = (cells: any[]) => <HStack spacing={gap}>{cells}</HStack>
  Widget.present(
    <VStack spacing={gap} frame={{ width, height }} widgetBackground="#141414">
      {row([cell("1", filterIn, asIs), cell("2", filterOut, asIs), cell("3", filterIn, borderless)])}
      {row([cell("4", filterIn, plain), cell("5", filterIn, strict), cell("6", filterInOne, strict)])}
      {row([cell("7", filterOut, strict, byMode), now("8"), cell("9", filterIn, strict, grayBear, 90)])}
    </VStack>, { policy: "after", date: new Date(Date.now() + 3600000) })
}

main()
