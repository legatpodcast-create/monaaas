import { DrugItem } from '../types';

const DB_NAME = 'rxassistant-cache';
const STORE = 'drugs';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getCachedDrugs(): Promise<DrugItem[] | null> {
  if (!('indexedDB' in window)) return null;
  const db = await openDb();
  return new Promise((resolve) => {
    const req = db.transaction(STORE).objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result?.length ? req.result : null);
    req.onerror = () => resolve(null);
  });
}

export async function cacheDrugs(drugs: DrugItem[]) {
  if (!('indexedDB' in window)) return;
  const db = await openDb();
  const tx = db.transaction(STORE, 'readwrite');
  const store = tx.objectStore(STORE);
  store.clear();
  for (const drug of drugs) store.put(drug);
}
