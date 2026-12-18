import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LEVELS, SIZE, applyFlip, createRun, flip, isSolved, moveBlocks, targetCells, type Cell } from '../src/games/gravity-flip/engine'

/** 空棋盘（全 0），用于构造规则边界场景 */
const empty = (): Cell[] => new Array<Cell>(SIZE * SIZE).fill(0)

/** 把关卡图形还原成可读的 6 行，便于断言失败时定位 */
const rows = (grid: readonly number[]): string[] =>
  Array.from({ length: SIZE }, (_, r) => grid.slice(r * SIZE, r * SIZE + SIZE).join(''))

test('墙会切断重力方向：方块不穿墙', () => {
  // 第 0 列：r1 是墙，方块在 r3，向上应停在 r2（墙下方），而不是棋盘顶部
  const grid = empty()
  grid[1 * SIZE] = 1
  const falls = moveBlocks(grid, [3 * SIZE], 'up')
  assert.deepEqual(falls, [{ from: 3 * SIZE, to: 2 * SIZE }])
  assert.deepEqual(applyFlip(grid, [3 * SIZE], 'up').blocks, [2 * SIZE])
})

test('同一段内的方块按方向依次贴紧，顺序不变', () => {
  const grid = empty()
  const blocks = [2 * SIZE, 4 * SIZE] // 同一列，中间隔一格
  assert.deepEqual(applyFlip(grid, blocks, 'up').blocks, [0, 1 * SIZE])
  // 向下时下方方块先贴底，数组顺序（即方块身份）保持不变
  assert.deepEqual(applyFlip(grid, blocks, 'down').blocks, [4 * SIZE, 5 * SIZE])
})

test('没有可移动空间时 falls 为空', () => {
  const grid = empty()
  assert.deepEqual(moveBlocks(grid, [0], 'up'), [])
  assert.deepEqual(moveBlocks(grid, [5 * SIZE], 'down'), [])
})

test('每个关卡的目标数与方块数一致，且初始状态未过关', () => {
  for (const level of LEVELS) {
    assert.equal(targetCells(level.grid).length, level.blocks.length, level.name)
    assert.equal(isSolved(level.grid, level.blocks), false, level.name)
  }
})

test('所有关卡都可解，且 par 等于最短解步数', () => {
  const dirs = ['up', 'right', 'down', 'left'] as const
  for (const level of LEVELS) {
    const seen = new Set<string>([level.blocks.join(',')])
    let frontier: number[][] = [level.blocks]
    let depth = 0
    let solvedAt = -1
    while (frontier.length && depth < 10 && solvedAt < 0) {
      depth += 1
      const next: number[][] = []
      for (const blocks of frontier) {
        for (const dir of dirs) {
          const moved = applyFlip(level.grid, blocks, dir).blocks
          if (isSolved(level.grid, moved)) {
            solvedAt = depth
            break
          }
          const key = moved.join(',')
          if (!seen.has(key)) {
            seen.add(key)
            next.push(moved)
          }
        }
        if (solvedAt >= 0) break
      }
      frontier = next
    }
    assert.equal(solvedAt, level.par, `${level.name} 最短解应为 par=${level.par}，实际 ${solvedAt}`)
  }
})

test('flip 计分：过关才加分，步数越少奖励越高', () => {
  const level = LEVELS[0]
  const run = createRun()
  const worse = flip({ ...run, moves: level.par }, 'down')
  const better = flip({ ...run, moves: 1 }, 'down')
  assert.equal(worse.result.solved, better.result.solved)
  if (better.result.solved) {
    assert.ok(better.result.scoreGain > worse.result.scoreGain)
    assert.equal(better.run.score, better.result.scoreGain)
  }
})

test('过关后 nextLevel / finished 标记正确，最后一关为 finished', () => {
  const last = createRun(LEVELS.length - 1)
  const out = flip(last, 'down')
  assert.equal(out.finished, out.result.solved)
  assert.equal(out.nextLevel, false)
})

test('createRun 对越界关卡索引做兜底', () => {
  assert.equal(createRun(-5).levelIndex, 0)
  assert.equal(createRun(99).levelIndex, LEVELS.length - 1)
})

test('关卡图形每行长度为 SIZE', () => {
  for (const level of LEVELS) {
    assert.equal(level.grid.length, SIZE * SIZE, level.name)
    assert.ok(rows(level.grid).every((r) => r.length === SIZE))
  }
})