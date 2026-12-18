/** 重力翻牌 —— 文案（按语言取，键前缀 gf 避免与主游戏 i18n 冲突） */

export interface GfCopy {
  title: string
  subtitle: string
  score: string
  best: string
  moves: string
  par: string
  hint: string
  hintFirst: string
  noMove: string
  levelUp: string
  solvedAll: string
  newRecord: string
  reset: string
  again: string
  home: string
}

const zh: GfCopy = {
  title: '重力翻牌',
  subtitle: 'GRAVITY FLIP',
  score: '分数',
  best: '最佳',
  moves: '步数',
  par: '参考',
  hint: '翻转重力，让所有能量块停在星门上。',
  hintFirst: '点击方向按钮，或使用键盘方向键。',
  noMove: '这一侧没有可移动的空间。',
  levelUp: '星门已点亮！进入 {name}。',
  solvedAll: '全部星门已点亮！总分 {score}，共 {moves} 步。',
  newRecord: '新纪录',
  reset: '重置本关',
  again: '再玩一次',
  home: '返回首页',
}

const en: GfCopy = {
  title: 'Gravity Flip',
  subtitle: 'GRAVITY FLIP',
  score: 'Score',
  best: 'Best',
  moves: 'Moves',
  par: 'Par',
  hint: 'Flip gravity and park every block on a gate.',
  hintFirst: 'Tap the arrow buttons or use the arrow keys.',
  noMove: 'Nothing can move that way.',
  levelUp: 'Gate lit! Entering {name}.',
  solvedAll: 'All gates lit! Score {score} in {moves} moves.',
  newRecord: 'New record',
  reset: 'Reset level',
  again: 'Play again',
  home: 'Back to home',
}

export const gfCopy = (lang: string): GfCopy => (lang.startsWith('en') ? en : zh)

/** 关卡名也按语言给一份（引擎里的 name 是中文主源）。 */
export const GF_LEVEL_NAMES: Record<'zh' | 'en', string[]> = {
  zh: ['初次翻转', '双星轨道', '折返回廊', '交错引力'],
  en: ['First Flip', 'Twin Orbits', 'Switchback', 'Cross Gravity'],
}

export const gfLevelName = (lang: string, index: number): string =>
  (lang.startsWith('en') ? GF_LEVEL_NAMES.en : GF_LEVEL_NAMES.zh)[index] ?? String(index + 1)

/** {name} / {score} / {moves} 占位符替换 */
export function gfFmt(s: string, params: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (_, k: string) => (k in params ? String(params[k]) : `{${k}}`))
}