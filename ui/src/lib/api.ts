import { invoke } from "@tauri-apps/api/core";
import type { CacheUsage, SearchHit, SyncFolderStatus, SyncStatus } from "@/lib/types";

export const api = {
  cacheUsage: () => invoke<CacheUsage>("cache_usage"),
  clearCache: () => invoke<void>("clear_cache"),
  exportNotes: (path: string, dryRun: boolean) => invoke<{ updated: number; removed: number; notes: number }>("export_notes", { path, dryRun }),
  autoSettings: () => invoke<{ rolling: { enabled: boolean; keep: number }; sync: { folder: string | null } }>("auto_settings"),
  setRolling: (enabled: boolean, keep: number) => invoke<{ rolling: { enabled: boolean; keep: number } }>("set_rolling", { enabled, keep }),
  setSyncFolder: (path: string | null) => invoke<{ sync: { folder: string | null } }>("set_sync_folder", { path }),
  syncStatus: () => invoke<SyncStatus>("sync_status"),
  syncNow: () => invoke<SyncStatus>("sync_now"),
  resolvePeer: (file: string, apply: boolean) => invoke<SyncStatus>("resolve_peer", { file, apply }),
  openBackupsFolder: () => invoke<void>("open_backups_folder"),
  openExternal: (url: string) => invoke<void>("open_external", { url }),
  openDisplay: () => invoke<void>("open_display"),
  closeDisplay: () => invoke<void>("close_display"),
  openReader: (pubId: string, lang: string, location: string) => invoke<void>("open_reader", { pubId, lang, location }),
};

// Remove display functions? Keep openDisplay/closeDisplay? We removed display entirely. Remove these lines.
