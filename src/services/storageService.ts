import { get, update } from 'idb-keyval'
import { initializeApp } from 'firebase/app'
import { getAuth, signInAnonymously } from 'firebase/auth'
import { collection, doc, getDocs, initializeFirestore, persistentLocalCache, setDoc } from 'firebase/firestore'
import { firebaseConfig, isCloud } from '../config/firebase'

export type Col = 'vocab' | 'readings' | 'essays' | 'translations' | 'stats'
export type Item = { id: string }
export interface Repo {
  list<T extends Item>(c: Col): Promise<T[]>
  put<T extends Item>(c: Col, v: T): Promise<void>
}
const LocalStorageIndexedDBAdapter: Repo = {
  async list<T extends Item>(c: Col) { return (await get<T[]>(c)) ?? [] },
  async put<T extends Item>(c: Col, v: T) { await update<T[]>(c, (a = []) => [...a.filter(x => x.id !== v.id), v]) },
}
function FirebaseAdapter(): Repo {
  const app = initializeApp(firebaseConfig)
  const db = initializeFirestore(app, { localCache: persistentLocalCache() })
  const auth = getAuth(app)
  const uid = async () => (await signInAnonymously(auth)).user.uid
  return {
    async list<T extends Item>(c: Col) { return (await getDocs(collection(db, 'users', await uid(), c))).docs.map(d => d.data() as T) },
    async put<T extends Item>(c: Col, v: T) { await setDoc(doc(db, 'users', await uid(), c, v.id), v as Record<string, unknown>) },
  }
}
export const repo: Repo = isCloud ? FirebaseAdapter() : LocalStorageIndexedDBAdapter
