import { useEffect, useState } from 'react'
import PdfLab from './components/PdfLab'
import Tutor from './components/Tutor'
import { isCloud } from './config/firebase'
import { repo } from './services/storageService'
import { sm2, speak, type Card } from './services/study'

const tabs = { read: 'Read', write: 'Write', translate: 'Translate', srs: 'SRS', stats: 'Stats' }

function Review({ card, left, onGrade }: { card: Card; left: number; onGrade: (q: number) => void }) {
  const [show, setShow] = useState(false)
  return <div className="card space-y-3">
    <p className="text-sm">{left} à réviser</p>
    <h2 className="text-3xl">{card.id}</h2>
    <button className="btn" onClick={() => speak(card.id)}>Écouter</button>
    {!show ? <button className="btn w-full" onClick={() => setShow(true)}>Voir la réponse</button> : <>
      <p>{card.sens}</p><p><em>{card.exemple}</em></p>
      <div className="grid grid-cols-4 gap-2">{([['Again', 1], ['Hard', 3], ['Good', 4], ['Easy', 5]] as const).map(([label, q]) =>
        <button key={label} className="btn" onClick={() => { setShow(false); onGrade(q) }}>{label}</button>)}</div>
    </>}
  </div>
}

export default function App() {
  const [tab, setTab] = useState('read')
  const [cards, setCards] = useState<Card[]>()
  const [done, setDone] = useState({ essays: 0, translations: 0 })
  const [error, setError] = useState('')
  useEffect(() => { repo.list<Card>('vocab').then(setCards).catch(() => setError('Impossible de lire vos données. Rechargez l’application.')) }, [])
  useEffect(() => {
    if (tab === 'stats') Promise.all([repo.list('essays'), repo.list('translations')]).then(([e, t]) => setDone({ essays: e.length, translations: t.length })).catch(() => {})
  }, [tab])

  const all = cards ?? []
  const save = (c: Card) => { setCards(a => [...(a ?? []).filter(x => x.id !== c.id), c]); repo.put('vocab', c).catch(() => setError('Sauvegarde impossible.')) }
  const due = all.filter(c => c.due <= Date.now()).sort((a, b) => a.due - b.due)
  const next = [...all].sort((a, b) => a.due - b.due)[0]
  const mastered = all.filter(c => c.interval >= 21).length
  const hard = all.filter(c => c.lapses).sort((a, b) => b.lapses - a.lapses).slice(0, 5)

  return <>
    <main className="mx-auto max-w-2xl space-y-4 p-4 pb-28">
      <h1 className="text-xl font-bold">PrépaLex X</h1>
      {error && <p role="alert">{error}</p>}
      {!cards && !error && <div className="card h-24 animate-pulse" aria-label="Chargement" />}
      {tab === 'read' && <PdfLab onSave={c => { if (cards && !all.some(x => x.id === c.id)) save(c) }} />}
      {tab === 'write' && <Tutor kind="write" />}
      {tab === 'translate' && <Tutor kind="translate" />}
      {tab === 'srs' && (due[0]
        ? <Review card={due[0]} left={due.length} onGrade={q => save(sm2(due[0], q))} />
        : <p>{next ? `Rien à réviser. Prochaine échéance : ${new Date(next.due).toLocaleDateString('fr-FR')}.` : 'Touchez un mot dans Read pour créer votre première carte.'}</p>)}
      {tab === 'stats' && <>
        <dl className="grid grid-cols-2 gap-3">{[['Mots enregistrés', all.length], ['À réviser', due.length], ['Maîtrise', `${all.length ? Math.round((100 * mastered) / all.length) : 0} %`], ['Rédactions corrigées', done.essays], ['Traductions corrigées', done.translations], ['Stockage', isCloud ? 'Firebase' : 'Local']].map(([k, v]) =>
          <div key={k} className="card"><dt className="text-sm">{k}</dt><dd className="text-2xl">{v}</dd></div>)}</dl>
        {hard.length > 0 && <div className="card"><h2 className="font-bold">Mots les plus oubliés</h2>{hard.map(c => <p key={c.id}>{c.id} ({c.lapses} fois)</p>)}</div>}
      </>}
    </main>
    <nav className="fixed inset-x-0 bottom-0 grid grid-cols-5 border-t border-[#38406e] bg-[#12162b] pb-[env(safe-area-inset-bottom)]">
      {Object.entries(tabs).map(([k, label]) => <button key={k} aria-current={tab === k} onClick={() => setTab(k)} className="min-h-14 font-sans text-sm aria-[current=true]:font-bold aria-[current=true]:text-[#ff8495]">{label}</button>)}
    </nav>
  </>
}
