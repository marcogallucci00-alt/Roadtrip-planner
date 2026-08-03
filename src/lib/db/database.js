import { openDB } from 'idb';

const DB_NAME = 'roadtrip-planner';
const DB_VERSION = 1;

/** @type {Promise<import('idb').IDBPDatabase> | null} */
let dbPromise = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('trips')) {
          db.createObjectStore('trips', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('stops')) {
          const stops = db.createObjectStore('stops', { keyPath: 'id' });
          stops.createIndex('by-trip', 'tripId');
          stops.createIndex('by-trip-day', ['tripId', 'day']);
        }
        if (!db.objectStoreNames.contains('vehicles')) {
          db.createObjectStore('vehicles', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('routeLegs')) {
          // Cached OSRM route legs keyed by "lat,lng|lat,lng" so repeated
          // computations (and reloads) don't re-hit the routing service.
          db.createObjectStore('routeLegs', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('kv')) {
          db.createObjectStore('kv');
        }
      },
    });
  }
  return dbPromise;
}

// --- Generic store helpers ------------------------------------------------

export async function getAll(storeName) {
  return (await getDb()).getAll(storeName);
}

export async function getAllByIndex(storeName, indexName, query) {
  return (await getDb()).getAllFromIndex(storeName, indexName, query);
}

export async function getOne(storeName, id) {
  return (await getDb()).get(storeName, id);
}

export async function put(storeName, value) {
  await (await getDb()).put(storeName, value);
  return value;
}

export async function remove(storeName, id) {
  await (await getDb()).delete(storeName, id);
}

export async function removeWhere(storeName, indexName, query) {
  const db = await getDb();
  const tx = db.transaction(storeName, 'readwrite');
  const index = tx.store.index(indexName);
  let cursor = await index.openCursor(query);
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

// --- Simple key/value store (app settings, small flags) -------------------

export async function kvGet(key, fallback = undefined) {
  const db = await getDb();
  const value = await db.get('kv', key);
  return value === undefined ? fallback : value;
}

export async function kvSet(key, value) {
  const db = await getDb();
  await db.put('kv', value, key);
}
