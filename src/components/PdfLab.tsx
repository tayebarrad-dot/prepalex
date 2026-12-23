import { useEffect, useState } from 'react'
import * as pdfjs from 'pdfjs-dist'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { get, set } from 'idb-keyval'
import { repo } from '../services/storageService'
import { newCard, speak, tutor, type Card, type Result } from '../services/study'

pdfjs.GlobalWorkerOptions.workerSrc = worker
type Book = { name: string; chunks: string[]; page: number }

export default function PdfLab({ onSave }: { onSave: (c: Card) => void }) {
  const [book, setBook] = useState<Book>()
  const [status, setStatus] = useState('')
  const [word, setWord] = useState('')
  const [info, setInfo] = useState<Result>()
  const [rate, setRate] = useState(1)
  useEffect(() => { get<Book>('book').then(setBook) }, [])

  const keep = (b: Book) => {
    setBook(b); set('book', b)
    repo.put('readings', { id: b.name, page: b.page, total: b.chunks.length }).catch(() => {})
  }
  async function upload(file?: File) {
    if (!file) return
    try {
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
      let text = ''
      for (let i = 1; i <= pdf.numPages; i++) {
        setStatus(`Extraction : page ${i}/${pdf.numPages}`)
        const { items } = await (await pdf.getPage(i)).getTextContent()
        text += items.map(t => ('str' in t ? t.str + (t.hasEOL ? '\n' : '') : '')).join('') + '\n'
      }
      const chunks = text.replace(/-\n/g, '').replace(/\s+/g, ' ').trim().match(/.{1,900}[.!?»](?=\s|$)|.{1,900}(?=\s|$)/g)
      if (!chunks) throw new Error('empty')
      keep({ name: file.name, chunks: chunks.map(c => c.trim()), page: 0 })
      setStatus('')
    } catch { setStatus('Aucun texte lisible. Ce PDF est peut-être scanné ou protégé.') }
  }
  async function lookup(w: string) {
    setWord(w); setInfo(undefined)
    try { setInfo({ ...(await tutor('word', `MOT: ${w}\nPASSAGE: ${book!.chunks[book!.page]}`)), mot: w }) }
    catch (e) { setInfo({ mot: w, demo: true, sens: (e as Error).message }) }
  }
  const shown = info?.mot === word ? info : undefined
  const speed = <button className="btn" onClick={() => setRate(rate === 1 ? 0.85 : 1)}>Vitesse {rate}×</button>

  return <section className="space-y-3">
    <label className="btn inline-flex cursor-pointer items-center">Importer un PDF<input type="file" accept="application/pdf" hidden onChange={e => upload(e.target.files?.[0])} /></label>
    {status && <p role="status">{status}</p>}
    {book && <>
      <p className="text-sm break-words">{book.name}, extrait {book.page + 1} sur {book.chunks.length}</p>
      <progress className="w-full" value={book.page + 1} max={book.chunks.length} />
      <article className="paper break-words">{book.chunks[book.page].split(/(aujourd['’]hui|[\p{L}-]+)/giu).map((t, i) =>
        i % 2 ? <span key={i} role="button" tabIndex={0} className="cursor-pointer hover:underline" onClick={() => lookup(t)} onKeyDown={e => e.key === 'Enter' && lookup(t)}>{t}</span> : t)}</article>
      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={!book.page} onClick={() => keep({ ...book, page: book.page - 1 })}>Précédent</button>
        <button className="btn" disabled={book.page >= book.chunks.length - 1} onClick={() => keep({ ...book, page: book.page + 1 })}>Suivant</button>
        <button className="btn" onClick={() => speak(book.chunks[book.page], rate)}>Écouter</button>
        {speed}
      </div>
    </>}
    {word && <aside className="sheet" role="dialog" aria-label={word}>
      <h2 className="text-2xl">{word}</h2>
      <div className="flex flex-wrap gap-2"><button className="btn" onClick={() => speak(word, rate)}>Écouter</button>{speed}<button className="btn" onClick={() => setWord('')}>Fermer</button></div>
      {!shown ? <p role="status">Analyse en contexte…</p> : <>
        <p>{shown.sens}</p>
        {!shown.demo && <>
          <p>Registre : {shown.registre}</p>
          <p>Synonymes soutenus : {shown.synonymes?.join(', ')}</p>
          <p><em>{shown.exemple}</em></p>
          <button className="btn w-full" onClick={() => { onSave(newCard(word.toLowerCase(), shown.sens!, shown.exemple!)); setWord('') }}>Ajouter au paquet SRS</button>
        </>}
      </>}
    </aside>}
  </section>
}
