/**
 * RESQ AI - Offline Storage & Synchronization Engine
 * Uses IndexedDB for resilient offline-first emergency persistence,
 * supporting large media blobs and idempotent client-side deduplication.
 */

export interface PendingOfflineReport {
  clientIncidentId: string;
  title: string;
  incidentType: string;
  description: string;
  severity: string;
  source: string;
  locationName: string;
  latitude: number;
  longitude: number;
  locationAccuracy: number;
  voiceTranscript?: string;
  mediaFiles?: Array<{
    id: string;
    name: string;
    size: number;
    type: string;
    blob?: Blob;
  }>;
  createdAt: string;
  syncState: 'PENDING' | 'SYNCING' | 'FAILED';
}

const DB_NAME = 'resq_ai_offline_db';
const STORE_NAME = 'pending_emergencies';
const DB_VERSION = 1;

function openOfflineDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB not supported on this browser'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'clientIncidentId' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Persists a pending emergency report to IndexedDB.
 */
export async function queueOfflineReport(report: PendingOfflineReport): Promise<void> {
  try {
    const db = await openOfflineDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(report);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('[RESQ AI Offline] Failed to queue report in IndexedDB:', err);
    throw err;
  }
}

/**
 * Retrieves all pending offline reports awaiting synchronization.
 */
export async function getPendingOfflineReports(): Promise<PendingOfflineReport[]> {
  try {
    const db = await openOfflineDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[RESQ AI Offline] Failed to retrieve pending reports:', err);
    return [];
  }
}

/**
 * Removes a synchronized emergency report from IndexedDB.
 */
export async function removePendingOfflineReport(clientIncidentId: string): Promise<void> {
  try {
    const db = await openOfflineDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(clientIncidentId);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('[RESQ AI Offline] Failed to delete report:', err);
  }
}

/**
 * Synchronizes all pending offline reports with the backend API.
 * Uses clientIncidentId for idempotent duplicate prevention.
 */
export async function syncPendingOfflineReports(): Promise<{ synced: number; failed: number }> {
  if (!navigator.onLine) {
    return { synced: 0, failed: 0 };
  }

  const pending = await getPendingOfflineReports();
  if (pending.length === 0) {
    return { synced: 0, failed: 0 };
  }

  let synced = 0;
  let failed = 0;

  for (const item of pending) {
    try {
      const response = await fetch('/api/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_incident_id: item.clientIncidentId,
          title: item.title,
          incident_type: item.incidentType,
          description: item.description,
          severity: item.severity,
          source: item.source,
          location_name: item.locationName,
          latitude: item.latitude,
          longitude: item.longitude,
          location_accuracy: item.locationAccuracy,
          voice_transcript: item.voiceTranscript,
        }),
      });

      if (response.ok) {
        await removePendingOfflineReport(item.clientIncidentId);
        synced += 1;
        console.info(`[RESQ AI Offline] Synchronized pending incident ${item.clientIncidentId}`);
      } else {
        failed += 1;
      }
    } catch (err) {
      console.warn(`[RESQ AI Offline] Sync retry failed for ${item.clientIncidentId}:`, err);
      failed += 1;
    }
  }

  return { synced, failed };
}
