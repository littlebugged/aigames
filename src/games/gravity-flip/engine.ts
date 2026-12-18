/** 重力翻牌 —— 规则引擎（纯逻辑，不碰 DOM，可独立单测）
 *
 * 规则：每次翻转重力，所有方块沿该方向滑动，直到贴住墙或棋盘边缘。
 * 墙把每条行/列切成互不连通的段落，方块只在段内滑动（不会穿墙）。
 * 所有星门都被方块占住即过关。
 */

export const SIZE = 6

export type Direction = 'up' | 'right' | 'down' | 'left'
/** 0 空 / 1 墙 / 2 星门 */
export type Cell = 0 | 1 | 2

export interface Level {
  name: string
  /** 参考步数（= 最短解长度） */
  par: number
  grid: Cell[]
  blocks: number[]
}

export interface Fall {
  from: number
  to: number
}

export interface FlipResult {
  direction: Direction
  falls: Fall[]
  solved: boolean
  scoreGain: number
}

export interface Run {
  levelIndex: number
  blocks: number[]
  moves: number
  score: number
}

export const indexOf = (r: number, c: number): number => r * SIZE + c
export const rowOf = (idx: number): number => Math.floor(idx / SIZE)
export const colOf = (idx: number): number => idx % SIZE

const makeGrid = (rows: string[]): Cell[] => {
  const grid: Cell[] = []
  for (const row of rows) {
    for (const ch of row) grid.push(ch === '#' ? 1 : ch === '*' ? 2 : 0)
  }
  return grid
}

/** 关卡数据经 BFS 验证：par 等于最短解步数。 */
export const LEVELS: Level[] = [
  {
    name: '初次翻转',
    par: 2,
    grid: makeGrid(['......', '#.....', '......', '.....#', '......', '*...#.']),
    blocks: [8],
  },
  {
    name: '双星轨道',
    par: 3,
    grid: makeGrid(['...#..', '....#.', '......', '*.#...', '*.....', '#.....']),
    blocks: [2, 21],
  },
  {
    name: '折返回廊',
    par: 4,
    grid: makeGrid(['......', '#..#..', '...*#.', '....*#', '......', '....#.']),
    blocks: [22, 8],
  },
  {
    name: '交错引力',
    par: 5,
    grid: makeGrid(['....#.', '.#....', '*#..#.', '#.....', '*.....', '*#....']),
    blocks: [25, 17, 24],
  },
]

/** 沿重力方向压紧：墙把线切成段落，段内方块压向段首。 */
export function moveBlocks(grid: readonly Cell[], blocks: readonly number[], direction: Direction): Fall[] {
  const occupied = new Set(blocks)
  const falls: Fall[] = []

  for (let line = 0; line < SIZE; line += 1) {
    let segment: number[] = []
    for (let pos = 0; pos <= SIZE; pos += 1) {
      const idx =
        pos < SIZE
          ? direction === 'left'
            ? indexOf(line, pos)
            : direction === 'right'
              ? indexOf(line, SIZE - 1 - pos)
              : direction === 'up'
                ? indexOf(pos, line)
                : indexOf(SIZE - 1 - pos, line)
          : -1
      if (idx >= 0 && grid[idx] !== 1) {
        segment.push(idx)
        continue
      }
      const movable = segment.filter((cell) => occupied.has(cell))
      const packed = segment.slice(0, movable.length)
      movable.forEach((from, i) => {
        const to = packed[i]
        if (to !== from) falls.push({ from, to })
      })
      segment = []
    }
  }

  return falls
}

export function applyFlip(grid: readonly Cell[], blocks: readonly number[], direction: Direction): { blocks: number[]; falls: Fall[] } {
  const falls = moveBlocks(grid, blocks, direction)
  const next = [...blocks]
  for (const fall of falls) {
    const i = next.indexOf(fall.from)
    if (i >= 0) next[i] = fall.to
  }
  return { blocks: next, falls }
}

export function targetCells(grid: readonly Cell[]): number[] {
  const cells: number[] = []
  grid.forEach((cell, idx) => {
    if (cell === 2) cells.push(idx)
  })
  return cells
}

export function isSolved(grid: readonly Cell[], blocks: readonly number[]): boolean {
  const targets = targetCells(grid)
  return targets.length > 0 && targets.length === blocks.length && targets.every((t) => blocks.includes(t))
}

/** 过关分：基础分 + 省步奖励（用参考步数 2 倍做上限）。 */
export function scoreForLevel(levelIndex: number, moves: number, par: number): number {
  return 180 + levelIndex * 40 + Math.max(0, par * 2 - moves) * 35
}

export function createRun(levelIndex = 0): Run {
  const safe = Math.max(0, Math.min(LEVELS.length - 1, levelIndex))
  return { levelIndex: safe, blocks: [...LEVELS[safe].blocks], moves: 0, score: 0 }
}

/** 走一步。返回新状态与本步结果；过关时 run 停在当前关的终态，由调用方决定是否进下一关。 */
export function flip(run: Run, direction: Direction): { run: Run; result: FlipResult; nextLevel: boolean; finished: boolean } {
  const level = LEVELS[run.levelIndex]
  const applied = applyFlip(level.grid, run.blocks, direction)
  const solved = isSolved(level.grid, applied.blocks)
  const moves = run.moves + 1
  const scoreGain = solved ? scoreForLevel(run.levelIndex, moves, level.par) : 0
  return {
    run: { ...run, blocks: applied.blocks, moves, score: run.score + scoreGain },
    result: { direction, falls: applied.falls, solved, scoreGain },
    nextLevel: solved && run.levelIndex < LEVELS.length - 1,
    finished: solved && run.levelIndex === LEVELS.length - 1,
  }
}