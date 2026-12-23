export type Card = { id: string; sens: string; exemple: string; ef: number; reps: number; interval: number; due: number; lapses: number }
export const newCard = (id: string, sens: string, exemple: string): Card => ({ id, sens, exemple, ef: 2.5, reps: 0, interval: 0, due: Date.now(), lapses: 0 })

/** SM-2: a failed card restarts and keeps its ease factor. */
export function sm2(c: Card, q: number): Card {
  if (q < 3) return { ...c, reps: 0, interval: 0, due: Date.now(), lapses: c.lapses + 1 }
  const reps = c.reps + 1
  const interval = reps === 1 ? 1 : reps === 2 ? 6 : Math.round(c.interval * c.ef)
  const ef = Math.max(1.3, c.ef + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  return { ...c, reps, interval, ef, due: Date.now() + interval * 86_400_000 }
}
export function speak(text: string, rate = 1) {
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'fr-FR'; u.rate = rate
  speechSynthesis.speak(u)
}
export type Task = 'word' | 'write' | 'translate'
export type Result = { demo?: boolean; sens?: string; registre?: string; synonymes?: string[]; exemple?: string; erreurs?: { extrait: string }[]; [k: string]: unknown }
const note = 'MODE DÉMO : aucune analyse réelle. Ajoutez ANTHROPIC_API_KEY sur Netlify.'
const demo: Record<Task, Result> = { word: { demo: true, sens: note }, write: { demo: true, methode: note }, translate: { demo: true, corrige: note } }

export async function tutor(task: Task, input: string): Promise<Result> {
  const r = await fetch('/api/ai-tutor', { method: 'POST', headers: { 'content-type': 'application/json', 'x-passcode': localStorage.getItem('passcode') ?? '' }, body: JSON.stringify({ task, input }) })
  if (r.status === 404 || r.status === 501) return demo[task]
  if (r.status === 401) {
    const p = prompt('Code d’accès')
    if (p) { localStorage.setItem('passcode', p); return tutor(task, input) }
  }
  if (!r.ok) throw new Error(`Analyse impossible (erreur ${r.status}). Réessayez.`)
  return r.json()
}
