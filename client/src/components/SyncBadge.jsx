import React from 'react';
import { Cloud, CloudOff, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function SyncBadge({ compact = false }) {
  const { isOnline, syncState, syncNow } = useApp();

  const isSyncing = syncState.status === 'syncing';
  const isOffline = !isOnline || syncState.status === 'offline';

  return (
    <button
      onClick={() => syncNow()}
      disabled={isSyncing}
      title="Tap to sync with self-hosted server"
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
        isOffline
          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
          : isSyncing
          ? 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
          : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
      }`}
    >
      {isSyncing ? (
        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
      ) : isOffline ? (
        <CloudOff className="w-3.5 h-3.5" />
      ) : (
        <Cloud className="w-3.5 h-3.5" />
      )}
      {!compact && (
        <span>
          {isSyncing
            ? 'Syncing...'
            : isOffline
            ? syncState.pendingCount > 0
              ? `Offline (${syncState.pendingCount})`
              : 'Offline'
            : syncState.pendingCount > 0
            ? `${syncState.pendingCount} pending`
            : 'Synced'}
        </span>
      )}
    </button>
  );
}
