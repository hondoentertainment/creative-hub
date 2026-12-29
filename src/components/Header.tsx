import { useEffect, useState } from "react";
import {
  isFirebaseConfigured,
  getSyncStatus,
  subscribeSyncStatus,
  type SyncStatus,
} from "../lib/firebaseSync";

interface HeaderProps {
  worksCount?: number;
  onCollectionsClick?: () => void;
  onAddClick: () => void;
  onBulkAddClick: () => void;
  onExportClick: () => void;
  onImportClick: () => void;
  onLoadSeedClick?: () => void;
  onShareClick: () => void;
}

export function Header({
  worksCount = 0,
  onCollectionsClick,
  onAddClick,
  onBulkAddClick,
  onExportClick,
  onImportClick,
  onLoadSeedClick,
  onShareClick,
}: HeaderProps) {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(getSyncStatus());

  useEffect(() => {
    return subscribeSyncStatus(setSyncStatus);
  }, []);

  return (
    <header className="header">
      <span className="header-kicker">Portfolio Command Center</span>
      <h1 className="header-title">Creative Hub</h1>
      <p className="header-subtitle">
        Your creative works and where to find them
        {worksCount > 0 && (
          <span className="header-count">
            · {worksCount} work{worksCount !== 1 ? "s" : ""}
          </span>
        )}
        {isFirebaseConfigured() && (
          <span className="header-sync-status" aria-live="polite">
            {" · "}
            {syncStatus === "syncing" && "Syncing…"}
            {syncStatus === "synced" && "Synced"}
            {syncStatus === "offline" && "Offline"}
            {syncStatus === "error" && "Sync error"}
          </span>
        )}
      </p>
      <div className="header-actions">
        {onCollectionsClick && (
          <button
            type="button"
            className="header-btn header-btn-ghost"
            onClick={onCollectionsClick}
            aria-label="Manage collections"
          >
            Collections
          </button>
        )}
        <button
          type="button"
          className="header-add-btn"
          onClick={onAddClick}
          aria-label="Add new creative work"
        >
          + Add Work
        </button>
        <button
          type="button"
          className="header-btn header-btn-secondary"
          onClick={onBulkAddClick}
          aria-label="Bulk add works from list"
        >
          Bulk add
        </button>
        <button
          type="button"
          className="header-btn header-btn-ghost"
          onClick={onExportClick}
          aria-label="Export backup"
        >
          Export
        </button>
        <button
          type="button"
          className="header-btn header-btn-ghost"
          onClick={onImportClick}
          aria-label="Import backup"
        >
          Import
        </button>
        {onLoadSeedClick && (
          <button
            type="button"
            className="header-btn header-btn-ghost"
            onClick={onLoadSeedClick}
            aria-label="Load seed works"
          >
            Load seed
          </button>
        )}
        <button
          type="button"
          className="header-btn header-btn-ghost"
          onClick={onShareClick}
          aria-label="Share your portfolio"
        >
          Share
        </button>
      </div>
    </header>
  );
}
