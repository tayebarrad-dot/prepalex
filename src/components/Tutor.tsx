import { useState } from 'react'
import { repo } from '../services/storageService'
import { tutor, type Result } from '../services/study'

const titles: Record<string, string> = { erreurs: 'Erreurs relevées', elevation: 'Niveau soutenu', methode: 'Méthode et argumentation', note: 'Note estimée (indicative)', paragraphe: 'Paragraphe modèle', corrige: 'Version corrigée', corrigeType: 'Corrigé type', justifications: 'Pourquoi ces choix' }

function useDraft(key: string) {
  const [v, setV] = useState(() => localStorage.getItem(key) ?? '')
  return [v, (s: string) => { setV(s); localStorage.setItem(key, s) }] as const
}
function marked(text: string, spans: string[]) {
  const safe = spans.filter(Boolean).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (!safe.length) return text
  return text.split(new RegExp(`(${safe.join('|')})`)).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p))
}

export default function Tutor({ kind }: { kind: 'write' | 'translate' }) {
  const write = kind === 'write'
  const modes = write ? ['Dissertation', 'Résumé', 'Synthèse', 'Essai argumentatif'] : ['Thème (arabe → français)', 'Version (français → arabe)']
  const [mode, setMode] = useState(modes[0])
  const [theme, setTheme] = useDraft('theme')
  const [source, setSource] = useDraft(`${kind}-source`)
  const [text, setText] = useDraft(`${kind}-text`)
  const [target, setTarget] = useState(100)
  const [result, setResult] = useState<Result>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const count = text.trim().split(/\s+/).filter(Boolean).length
  const summary = mode === 'Résumé'

  async function submit() {
    setBusy(true); setError(''); setResult(undefined)
    try {
      const input = write
        ? `MODE: ${mode}${summary ? ` (cible ${target} mots ±10 %, copie ${count} mots)` : ''}\nTHÈME: ${theme}\nSUJET OU TEXTE SOURCE: ${source}\nCOPIE: ${text}`
        : `SENS: ${mode}\nSOURCE: ${source}\nTRADUCTION: ${text}`
      const r = await tutor(kind, input)
      setResult(r)
      if (!r.demo) repo.put(write ? 'essays' : 'translations', { id: String(Date.now()), mode, source, text, result: r }).catch(() => setError('Correction affichée mais non sauvegardée.'))
    } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }

  return <section className="space-y-3">
    <select className="field" aria-label="Exercice" value={mode} onChange={e => { setMode(e.target.value); setResult(undefined) }}>{modes.map(m => <option key={m}>{m}</option>)}</select>
    {write && <input className="field" placeholder="Thème de l’année" value={theme} onChange={e => setTheme(e.target.value)} />}
    {summary && <label className="block">Nombre de mots visé<input className="field" type="number" value={target} onChange={e => setTarget(+e.target.value)} /></label>}
    <textarea className="field" dir="auto" rows={4} placeholder={write ? 'Sujet ou texte à résumer' : 'Texte à traduire'} value={source} onChange={e => setSource(e.target.value)} />
    <textarea className="field" dir="auto" rows={10} placeholder={write ? 'Votre copie' : 'Votre traduction'} value={text} onChange={e => setText(e.target.value)} />
    <p className="text-sm">{count} mots{summary && ` (attendu : ${Math.ceil(target * 0.9)} à ${Math.floor(target * 1.1)})`}</p>
    <button className="btn w-full" disabled={busy || !text.trim() || (!write && !source.trim())} onClick={submit}>{busy ? 'Correction en cours…' : 'Corriger'}</button>
    {error && <p role="alert">{error}</p>}
    {result?.erreurs && <div className="paper whitespace-pre-wrap" dir="auto">{marked(text, result.erreurs.map(e => e.extrait))}</div>}
    {result && Object.entries(result).filter(([k]) => titles[k]).map(([k, v]) => <div key={k} className="card">
      <h2 className="font-bold">{titles[k]}</h2>
      {Array.isArray(v)
        ? <ul className="divide-y divide-[#38406e]">{v.map((o, i) => <li key={i} className="py-2">{Object.values(o as object).map((x, j) => <p key={j} dir="auto" className="first:font-semibold">{String(x)}</p>)}</li>)}</ul>
        : <p dir="auto" className="whitespace-pre-wrap">{String(v)}</p>}
    </div>)}
  </section>
}
