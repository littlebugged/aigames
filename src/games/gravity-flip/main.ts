/** 重力翻牌 —— 入口：boot / 主循环 / 输入 / 存档（不依赖主游戏 App） */

import './main.css'
import { createRun, flip, type Direction, type Run } from './engine'
import { VIEW_H, VIEW_W, draw, hitButton, type RenderState } from './renderer'
import { gfCopy, gfFmt, gfLevelName } from '../../i18n/games/gravity-flip'

const BEST_KEY = 'gravity-flip:v1:best'

const readBest = (): number => {
  try {
    return Number(localStorage.getItem(BEST_KEY) ?? 0) || 0
  } catch {
    return 0
  }
}

const writeBest = (n: number): void => {
  try {
    localStorage.setItem(BEST_KEY, String(n))
  } catch {
    /* 隐私模式下存不下就算了，不影响玩 */
  }
}

class Game {
  private ctx: CanvasRenderingContext2D
  private copy = gfCopy(document.documentElement.lang)
  private run: Run = createRun()
  private best = readBest()
  private message = ''
  private totalMoves = 0
  private finished = false
  private hover: string | null = null
  private pulse = 0
  private raf = 0

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) throw new Error('canvas 2d unavailable')
    this.ctx = ctx
    this.message = this.copy.hintFirst
    this.bind()
    this.resize()
    this.raf = requestAnimationFrame(this.loop)
  }

  private state(): RenderState {
    return {
      levelIndex: this.run.levelIndex,
      blocks: this.run.blocks,
      score: this.run.score,
      best: this.best,
      moves: this.run.moves,
      message: this.message,
      finished: this.finished,
      totalMoves: this.totalMoves,
      pulse: this.pulse,
    }
  }

  private loop = (t: number): void => {
    this.pulse = t
    this.ctx.setTransform(this.canvas.width / VIEW_W, 0, 0, this.canvas.height / VIEW_H, 0, 0)
    draw(this.ctx, this.state(), this.copy, gfLevelName(document.documentElement.lang, this.run.levelIndex), this.hover)
    this.raf = requestAnimationFrame(this.loop)
  }

  /** canvas 的实际像素尺寸按容器与 dpr 决定，逻辑坐标始终是 VIEW_W×VIEW_H */
  private resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const box = this.canvas.parentElement?.getBoundingClientRect()
    const w = box?.width || window.innerWidth
    const h = box?.height || window.innerHeight
    const scale = Math.min(w / VIEW_W, h / VIEW_H)
    this.canvas.style.width = `${VIEW_W * scale}px`
    this.canvas.style.height = `${VIEW_H * scale}px`
    this.canvas.width = Math.round(VIEW_W * scale * dpr)
    this.canvas.height = Math.round(VIEW_H * scale * dpr)
  }

  /** 屏幕坐标 → 逻辑坐标 */
  private toLocal(e: PointerEvent): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * VIEW_W, y: ((e.clientY - r.top) / r.height) * VIEW_H }
  }

  private bind(): void {
    window.addEventListener('resize', this.resize)
    this.canvas.addEventListener('pointerdown', (e) => {
      const p = this.toLocal(e)
      const hit = hitButton(p.x, p.y)
      if (hit === 'again') return this.restart()
      if (hit === 'home') return void (location.href = document.documentElement.lang.startsWith('en') ? '/en/' : '/')
      if (hit === 'reset') return this.resetLevel()
      if (hit) this.step(hit)
    })
    this.canvas.addEventListener('pointermove', (e) => {
      const p = this.toLocal(e)
      const hit = hitButton(p.x, p.y)
      this.hover = hit
      this.canvas.style.cursor = hit && !this.finished ? 'pointer' : hit ? 'pointer' : 'default'
    })
    window.addEventListener('keydown', (e) => {
      const map: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }
      const dir = map[e.key]
      if (dir) {
        e.preventDefault()
        this.step(dir)
      } else if (e.key === 'r' || e.key === 'R') this.resetLevel()
    })
  }

  private step(dir: Direction): void {
    if (this.finished) return
    const out = flip(this.run, dir)
    if (out.result.falls.length === 0) {
      this.message = this.copy.noMove
      return
    }
    this.run = out.run
    this.totalMoves += 1
    if (out.finished) {
      this.finished = true
      if (this.run.score > this.best) {
        this.best = this.run.score
        writeBest(this.best)
      }
      this.message = gfFmt(this.copy.solvedAll, { score: this.run.score, moves: this.totalMoves })
      return
    }
    if (out.nextLevel) {
      this.message = gfFmt(this.copy.levelUp, { name: gfLevelName(document.documentElement.lang, this.run.levelIndex + 1) })
      this.run = createRun(this.run.levelIndex + 1)
    } else {
      this.message = this.copy.hint
    }
  }

  private resetLevel(): void {
    if (this.finished) return
    this.run = { ...createRun(this.run.levelIndex), score: this.run.score }
    this.message = this.copy.hint
  }

  private restart(): void {
    this.run = createRun()
    this.totalMoves = 0
    this.finished = false
    this.message = this.copy.hintFirst
  }

  destroy(): void {
    cancelAnimationFrame(this.raf)
    window.removeEventListener('resize', this.resize)
  }
}

function boot(): void {
  const canvas = document.getElementById('c') as HTMLCanvasElement | null
  const ui = document.getElementById('ui')
  const stage = document.getElementById('stage')
  if (!canvas || !ui || !stage) return
  try {
    new Game(canvas)
    document.body.classList.add('ready')
  } catch (err) {
    console.error(err)
    const en = document.documentElement.lang.startsWith('en')
    ui.innerHTML = `<div class="boot-error"><h2>${en ? 'The game failed to start' : '游戏启动失败'}</h2><p>${en ? 'Please use a recent browser with Canvas enabled, then refresh.' : '请使用较新的浏览器并开启 Canvas 后刷新重试。'}</p><button class="btn primary lg">${en ? 'Refresh' : '刷新页面'}</button></div>`
    ui.querySelector('button')?.addEventListener('click', () => location.reload())
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
else boot()