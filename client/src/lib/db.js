import { openDB } from 'idb';

const DB_NAME = 'ironlog-local';
const DB_VERSION = 1;

let dbPromise;

export function getLocalDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('exercises')) {
          db.createObjectStore('exercises', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('routines')) {
          db.createObjectStore('routines', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('workouts')) {
          db.createObjectStore('workouts', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('syncQueue')) {
          db.createObjectStore('syncQueue', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      }
    });
  }
  return dbPromise;
}

export async function getAllActive(storeName) {
  const db = await getLocalDB();
  const all = await db.getAll(storeName);
  return all.filter((item) => !item.deleted);
}

export async function putMany(storeName, items) {
  if (!items || items.length === 0) return;
  const db = await getLocalDB();
  const tx = db.transaction(storeName, 'readwrite');
  for (const item of items) {
    tx.store.put(item);
  }
  await tx.done;
}

export async function putOne(storeName, item) {
  const db = await getLocalDB();
  await db.put(storeName, item);
}

export async function queueChange(entity, record) {
  const db = await getLocalDB();
  const key = `${entity}:${record.id}`;
  await db.put('syncQueue', {
    key,
    entity,
    record,
    queuedAt: Date.now()
  });
}

export async function getSyncQueue() {
  const db = await getLocalDB();
  return db.getAll('syncQueue');
}

export async function clearSyncQueueKeys(keys) {
  const db = await getLocalDB();
  const tx = db.transaction('syncQueue', 'readwrite');
  for (const key of keys) {
    tx.store.delete(key);
  }
  await tx.done;
}

export async function getMeta(key, fallback = null) {
  const db = await getLocalDB();
  const row = await db.get('meta', key);
  return row ? row.value : fallback;
}

export async function setMeta(key, value) {
  const db = await getLocalDB();
  await db.put('meta', { key, value });
}
