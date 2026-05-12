export function scoreTone(score: number): string {
  if (score > 0) return 'text-emerald-300'
  if (score < 0) return 'text-rose-300'
  return 'text-slate-300'
}

export function scoreLabel(score: number): string {
  return score > 0 ? `+${score}` : `${score}`
}
