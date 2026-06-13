import {
  Box,
  Scrollbar,
  Text,
  render,
  useApp,
  useInput,
  useScrollController,
  useStdout,
} from "silvery"
import {type FC, memo, useEffect, useMemo, useState, type ReactNode} from "react"

// 每行重复的基础句子
const baseSentence =
  "Silvery 用 cell 级 diff。观察长文本每秒只多一个字时，静态前缀会不会跟着闪。"

// 静态前缀行数
const staticPrefixLineCount = 120

// 会变区块行数
const growingLineCount = 120

// 每秒追加字符
const growChar = "字"

// 定时器间隔（毫秒）
const tickIntervalMs = 1000

// 生成静态前缀单行
const buildStaticLineText = (lineIndex: number): string => {
  return `[static ${String(lineIndex + 1).padStart(3, "0")}] ${baseSentence}`
}

// 生成会变区块单行
const buildGrowingLineText = (lineIndex: number): string => {
  return `[grow ${String(lineIndex + 1).padStart(3, "0")}] ${baseSentence}`
}

// 生成行数组
const buildLines = (
  lineCount: number,
  buildLine: (lineIndex: number) => string,
): string[] => {
  return Array.from({length: lineCount}, (_, lineIndex) => buildLine(lineIndex))
}

// 单行 Text
const BodyLine: FC<{line: string}> = memo(({line}) => {
  return <Text>{line}</Text>
})

// ScrollArea 同款 + 键盘滚动；render 需 mouse:true 才有滚轮
const BodyScrollArea: FC<{children: ReactNode}> = ({children}) => {
  const controller = useScrollController()
  const {stdout} = useStdout()
  const viewportRows = Math.max(1, (stdout.rows ?? 24) - 3)

  useInput((_input, key) => {
    const page = controller.viewportHeight || 10

    if (key.pageUp) {
      controller.setScrollOffset(Math.max(0, controller.scrollOffset - page))
      return
    }
    if (key.pageDown) {
      controller.setScrollOffset(
        Math.min(controller.maxScroll, controller.scrollOffset + page),
      )
      return
    }
    if (key.upArrow || _input === "k") {
      controller.setScrollOffset(Math.max(0, controller.scrollOffset - 1))
    }
    if (key.downArrow || _input === "j") {
      controller.setScrollOffset(
        Math.min(controller.maxScroll, controller.scrollOffset + 1),
      )
    }
  })

  return (
    <Box
      flexDirection="column"
      flexGrow={1}
      flexShrink={1}
      minHeight={0}
      height={viewportRows}
      position="relative"
    >
      <Box
        flexDirection="column"
        flexGrow={1}
        flexShrink={1}
        minWidth={0}
        minHeight={0}
        overflow="scroll"
        scrollOffset={controller.scrollOffset}
        onWheel={controller.onWheel}
        onLayout={(rect) => controller.setViewportHeight(rect.height)}
      >
        <Box
          flexDirection="column"
          flexShrink={0}
          onLayout={(rect) => controller.setContentHeight(rect.height)}
        >
          {children}
        </Box>
      </Box>
      {controller.viewportHeight > 0 ? (
        <Scrollbar
          trackHeight={controller.viewportHeight}
          scrollableRows={controller.maxScroll}
          scrollOffset={controller.scrollOffset}
          onScrollOffsetChange={controller.setScrollOffset}
        />
      ) : null}
    </Box>
  )
}

// 静态前缀：无 state
const StaticPrefixBlock: FC = memo(() => {
  const lines = useMemo(
    () => buildLines(staticPrefixLineCount, buildStaticLineText),
    [],
  )

  return (
    <Box flexDirection="column">
      <Text color="gray">── 静态前缀（不应 re-render）──</Text>
      {lines.map((line, lineIndex) => (
        <BodyLine key={lineIndex} line={line} />
      ))}
    </Box>
  )
})

// 会变区块：仅最后一行 append
const GrowingLinesBlock: FC = () => {
  const [lines, setLines] = useState(() =>
    buildLines(growingLineCount, buildGrowingLineText),
  )

  useEffect(() => {
    const timer = setInterval(() => {
      setLines((currentLines) => {
        const nextLines = [...currentLines]
        const lastIndex = nextLines.length - 1
        nextLines[lastIndex] = `${nextLines[lastIndex]}${growChar}`
        return nextLines
      })
    }, tickIntervalMs)

    return () => {
      clearInterval(timer)
    }
  }, [])

  return (
    <Box flexDirection="column" marginTop={1}>
      <Text color="gray">── 会变区块（仅最后一行 append）──</Text>
      {lines.map((line, lineIndex) => (
        <BodyLine key={lineIndex} line={line} />
      ))}
    </Box>
  )
}

const App: FC = () => {
  const {exit} = useApp()

  useInput((input) => {
    if (input === "q") {
      exit()
    }
  })

  return (
    <Box flexDirection="column" flexGrow={1} minHeight={0}>
      <Text bold>Silvery 长文本 append 闪屏对比</Text>
      <Text color="gray">
        上 {staticPrefixLineCount} 行静态 | 下 {growingLineCount} 行 | 每{" "}
        {tickIntervalMs / 1000}s 末行 +1「{growChar}」| 滚轮/↑↓jk 滚动 | q 退出
      </Text>
      <BodyScrollArea>
        <StaticPrefixBlock />
        <GrowingLinesBlock />
      </BodyScrollArea>
    </Box>
  )
}

await render(<App />, undefined, {mouse: true}).run()
