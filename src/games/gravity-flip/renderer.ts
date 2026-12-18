/** 重力翻牌 —— Canvas2D 渲染层（只读游戏状态，不驱动逻辑） */

import { LEVELS, SIZE, colOf, rowOf, targetCells, type Cell } from './engine'

export const VIEW_W = 960
export const VIEW_H = 720

const CELL = 64
const GAP = 8
const BOARD_PX = SIZE * CELL + (SIZE - 1) * GAP
const BOARD_X = (VIEW_W - BOARD_PX) / 2 - 120
const BOARD_Y = 156

const C = {
  bgTop: '#07111f',
  bgBottom: '#15133b',
  panel: '#0c1b31',
  grid: '#102744',
  gridAlt: '#0d203a',
  wall: '#314b70',
  wallEdge: '#6388b4',
  target: '#1c5c73',
  targetEdge: '#59e6ff',
  block: '#5ce1e6',
  blockAlt: '#8b7dff',
  text: '#eaf7ff',
  dim: '#8fa6c4',
  gold: '#ffd166',
}

export interface RenderState {
  levelIndex: number
  blocks: number[]
  score: number
  best: number
  moves: number
  message: string
  finished: boolean
  totalMoves: number
  pulse: number
}

export const cellX = (c: number): number => BOARD_X + CELL / 2 + c * (CELL + GAP)
export const cellY = (r: number): number => BOARD_Y + CELL / 2 + r * (CELL + GAP)

/** 方向按钮的命中区（逻辑坐标） */
export const BUTTONS: { dir: 'up' | 'down' | 'left' | 'right'; x: number; y: number; label: string }[] = (() => {
  const x = BOARD_X + BOARD_PX + 116
  const y = BOARD_Y + 156
  return [
    { dir: 'up', x, y: y - 74, label: '↑' },
    { dir: 'left', x: x - 74, y, label: '←' },
    { dir: 'down', x, y: y + 74, label: '↓' },
    { dir: 'right', x: x + 74, y, label: '→' },
  ]
})()

export const RESET_RECT = { x: BOARD_X + BOARD_PX + 116, y: BOARD_Y + 310, w: 96, h: 32 }
export const AGAIN_RECT = { x: VIEW_W / 2, y: 470, w: 180, h: 52 }
export const HOME_RECT = { x: VIEW_W / 2, y: 550, w: 180, h: 44 }

const inRect = (x: number, y: number, r: { x: number; y: number; w: number; h: number }): boolean =>
  Math.abs(x - r.x) <= r.w / 2 && Math.abs(y - r.y) <= r.h / 2

export function hitButton(x: number, y: number): 'up' | 'down' | 'left' | 'right' | 'reset' | 'again' | 'home' | null {
  if (inRect(x, y, AGAIN_RECT)) return 'again'
  if (inRect(x, y, HOME_RECT)) return 'home'
  for (const b of BUTTONS) if (Math.abs(x - b.x) <= 29 && Math.abs(y - b.y) <= 29) return b.dir
  if (inRect(x, y, RESET_RECT)) return 'reset'
  return null
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function draw(ctx: CanvasRenderingContext2D, s: RenderState, copy: { title: string; subtitle: string; score: string; best: string; moves: string; par: string; hint: string; reset: string; again: string; home: string }, levelName: string, hover: string | null): void {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H)
  bg.addColorStop(0, C.bgTop)
  bg.addColorStop(1, C.bgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, VIEW_W, VIEW_H)

  ctx.fillStyle = 'rgba(89,230,255,0.16)'
  for (let i = 0; i < 34; i += 1) {
    const x = (i * 137) % VIEW_W
    const y = (i * 311) % VIEW_H
    ctx.beginPath()
    ctx.arc(x, y, 1 + (i % 3), 0, Math.PI * 2)
    ctx.fill()
  }

  const grid = LEVELS[s.levelIndex].grid
  ctx.fillStyle = C.panel
  roundRect(ctx, BOARD_X - 18, BOARD_Y - 18, BOARD_PX + 36, BOARD_PX + 36, 18)
  ctx.fill()
  ctx.strokeStyle = '#2b5279'
  ctx.lineWidth = 2
  ctx.stroke()

  for (let i = 0; i < SIZE * SIZE; i += 1) {
    const x = cellX(colOf(i)) - CELL / 2
    const y = cellY(rowOf(i)) - CELL / 2
    const cell: Cell = grid[i]
    ctx.fillStyle = cell === 1 ? C.wall : (rowOf(i) + colOf(i)) % 2 === 0 ? C.grid : C.gridAlt
    roundRect(ctx, x, y, CELL, CELL, 10)
    ctx.fill()
    ctx.strokeStyle = cell === 1 ? C.wallEdge : '#21415f'
    ctx.lineWidth = 1.5
    ctx.stroke()
    if (cell === 2) {
      const cx = cellX(colOf(i))
      const cy = cellY(rowOf(i))
      const r = 16 + Math.sin(s.pulse / 900) * 2
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(28,92,115,0.34)'
      ctx.fill()
      ctx.strokeStyle = C.targetEdge
      ctx.lineWidth = 3
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(cx, cy, 5, 0, Math.PI * 2)
      ctx.fillStyle = C.targetEdge
      ctx.fill()
    }
  }

  s.blocks.forEach((idx, i) => {
    const x = cellX(colOf(idx))
    const y = cellY(rowOf(idx))
    ctx.fillStyle = i % 2 === 0 ? C.block : C.blockAlt
    roundRect(ctx, x - (CELL - 16) / 2, y - (CELL - 16) / 2, CELL - 16, CELL - 16, 8)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.34)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x, y, 7, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.fill()
  })

  // HUD
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = C.text
  ctx.font = 'bold 20px system-ui, sans-serif'
  ctx.fillText(copy.title, 48, 44)
  ctx.fillStyle = '#6f8bad'
  ctx.font = '12px system-ui, sans-serif'
  ctx.fillText(copy.subtitle, 48, 72)
  ctx.fillStyle = C.dim
  ctx.font = '15px system-ui, sans-serif'
  ctx.fillText(`${copy.best} ${Math.max(s.best, s.score)}`, 48, 108)

  ctx.textAlign = 'right'
  ctx.fillStyle = C.targetEdge
  ctx.font = 'bold 17px system-ui, sans-serif'
  ctx.fillText(`${s.levelIndex + 1}/${LEVELS.length} ${levelName}`, VIEW_W - 48, 44)
  ctx.fillStyle = C.gold
  ctx.font = 'bold 24px system-ui, sans-serif'
  ctx.fillText(`${copy.score} ${s.score}`, VIEW_W - 48, 80)
  ctx.fillStyle = C.dim
  ctx.font = '15px system-ui, sans-serif'
  ctx.fillText(`${copy.moves} ${s.moves} / ${copy.par} ${LEVELS[s.levelIndex].par}`, VIEW_W - 48, 112)

  // 方向按钮
  ctx.textAlign = 'center'
  ctx.fillStyle = C.dim
  ctx.font = '14px system-ui, sans-serif'
  ctx.fillText(copy.hint, BOARD_X + BOARD_PX + 116, BOARD_Y + 2)
  for (const b of BUTTONS) {
    const on = hover === b.dir
    ctx.fillStyle = on ? '#14345a' : C.panel
    roundRect(ctx, b.x - 29, b.y - 29, 58, 58, 10)
    ctx.fill()
    ctx.strokeStyle = on ? C.targetEdge : '#315b82'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = on ? C.targetEdge : C.text
    ctx.font = 'bold 28px system-ui, sans-serif'
    ctx.fillText(b.label, b.x, b.y)
  }
  ctx.fillStyle = hover === 'reset' ? C.text : C.dim
  ctx.font = '14px system-ui, sans-serif'
  ctx.fillText(copy.reset, RESET_RECT.x, RESET_RECT.y)

  // 底部提示
  ctx.fillStyle = C.dim
  ctx.font = '15px system-ui, sans-serif'
  ctx.fillText(s.message || copy.hint, VIEW_W / 2, 682)

  if (s.finished) {
    ctx.fillStyle = 'rgba(7,17,31,0.86)'
    ctx.fillRect(0, 0, VIEW_W, VIEW_H)
    ctx.textAlign = 'center'
    ctx.fillStyle = C.text
    ctx.font = 'bold 30px system-ui, sans-serif'
    ctx.fillText(s.message, VIEW_W / 2, 380)
    ctx.fillStyle = hover === 'again' ? C.targetEdge : C.block
    roundRect(ctx, AGAIN_RECT.x - AGAIN_RECT.w / 2, AGAIN_RECT.y - AGAIN_RECT.h / 2, AGAIN_RECT.w, AGAIN_RECT.h, 12)
    ctx.fill()
    ctx.fillStyle = C.bgTop
    ctx.font = 'bold 19px system-ui, sans-serif'
    ctx.fillText(copy.again, AGAIN_RECT.x, AGAIN_RECT.y)
    ctx.fillStyle = hover === 'home' ? C.text : C.dim
    ctx.font = '16px system-ui, sans-serif'
    ctx.fillText(copy.home, HOME_RECT.x, HOME_RECT.y)
  }
}

/** 供测试/调试用：星门格子列表 */
export const gatesOf = (levelIndex: number): number[] => targetCells(LEVELS[levelIndex].grid)