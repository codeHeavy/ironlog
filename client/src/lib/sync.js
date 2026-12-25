import {
  clearSyncQueueKeys,
  getMeta,
  getSyncQueue,
  putMany,
  setMeta
} from './db';

export async function performSync() {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, offline: true };
  }

  const queue = await getSyncQueue();
  const lastSyncAt = (await getMeta('lastSyncAt', 0)) || 0;
  const pendingSettings = await getMeta('pendingSettings', null);

  const changes = {
    exercises: [],
    routines: [],
    workouts: []
  };

  for (const item of queue) {
    if (changes[item.entity]) {
      changes[item.entity].push(item.record);
    }
  }
  if (pendingSettings) {
    changes.settings = pendingSettings;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ since: lastSyncAt, changes }),
      signal: controller.signal
    });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Sync failed (${res.status})`);
    }

    const data = await res.json();

    if (data.exercises?.length) await putMany('exercises', data.exercises);
    if (data.routines?.length) await putMany('routines', data.routines);
    if (data.workouts?.length) await putMany('workouts', data.workouts);
    if (data.settings && Object.keys(data.settings).length) {
      const current = (await getMeta('settings', {})) || {};
      await setMeta('settings', { ...current, ...data.settings });
    }

    if (queue.length > 0) {
      await clearSyncQueueKeys(queue.map((q) => q.key));
    }
    if (pendingSettings) {
      await setMeta('pendingSettings', null);
    }
    await setMeta('lastSyncAt', data.serverTime || Date.now());

    return { ok: true, serverTime: data.serverTime };
  } catch (err) {
    clearTimeout(timeout);
    return { ok: false, offline: true, error: err.message };
  }
}
