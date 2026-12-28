import { useEffect, useRef, useState } from "react";
import type { CreativeWork, WorkFilter, WorkType, SortOption, ViewMode } from "../types";
import { useWorks } from "../hooks/useWorks";
import { Header } from "../components/Header";
import { WorkGrid } from "../components/WorkGrid";
import { WorkForm } from "../components/WorkForm";
import { WorkDetailModal } from "../components/WorkDetailModal";
import { BulkLoadModal } from "../components/BulkLoadModal";
import { ImportModal } from "../components/ImportModal";
import { ConfirmModal } from "../components/ConfirmModal";
import { Toast } from "../components/Toast";
import { AboutSection } from "../components/AboutSection";
import { CollectionModal } from "../components/CollectionModal";
import { useCollections } from "../hooks/useCollections";
import { ShareModal } from "../components/ShareModal";
import { getAbout, saveAbout } from "../store/aboutStore";
import { onSaveFailed } from "../store/storage";
import { exportToJson, parseImportFile } from "../utils/exportImport";
import type { Portfolio } from "../utils/portfolio";
import { mergePortfolios } from "../utils/portfolio";

export function Home() {
  const { works, add, addMany, update, remove, restore, replaceAll, reorder } = useWorks();
  const {
    collections,
    replaceAll: replaceCollections,
    add: addCollection,
    update: updateCollection,
    remove: removeCollection,
    addWork: addWorkToCollection,
    removeWork: removeWorkFromCollection,
  } = useCollections();
  const [filter, setFilter] = useState<WorkFilter>("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [formOpen, setFormOpen] = useState(false);
  const [editingWork, setEditingWork] = useState<CreativeWork | null>(null);
  const [detailWork, setDetailWork] = useState<CreativeWork | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [importing, setImporting] = useState<Portfolio | null>(null);
  const [sharing, setSharing] = useState<Portfolio | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  // The profile keeps its own state, so a new key reloads it after an import.
  const [aboutKey, setAboutKey] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState<CreativeWork | null>(null);
  const [deletedForToast, setDeletedForToast] = useState<CreativeWork | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => onSaveFailed(() => setSaveFailed(true)), []);

  const portfolio = (): Portfolio => ({ works, collections, about: getAbout() });

  const handleAddClick = () => {
    setEditingWork(null);
    setFormOpen(true);
  };

  const handleEdit = (work: CreativeWork) => {
    setEditingWork(work);
    setFormOpen(true);
  };

  const handleFormSubmit = (data: Omit<CreativeWork, "id" | "createdAt">) => {
    if (editingWork) {
      update(editingWork.id, data);
      setSuccessMessage("Work updated");
    } else {
      add(data);
      setSuccessMessage("Work added");
    }
    setFormOpen(false);
    setEditingWork(null);
  };

  const handleFormCancel = () => {
    setFormOpen(false);
    setEditingWork(null);
  };

  const handleDelete = (work: CreativeWork) => {
    setConfirmDelete(work);
  };

  const handleDeleteConfirm = () => {
    if (confirmDelete) {
      remove(confirmDelete.id);
      setDeletedForToast(confirmDelete);
      setConfirmDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setConfirmDelete(null);
  };

  const handleUndo = () => {
    if (deletedForToast) {
      restore(deletedForToast);
      setDeletedForToast(null);
    }
  };

  const handleToastDismiss = () => {
    setDeletedForToast(null);
  };

  const handleBulkImport = (items: { title: string; type: WorkType; driveUrl: string; description?: string }[]) => {
    addMany(items);
    setBulkOpen(false);
  };

  const handleExport = () => {
    exportToJson(portfolio());
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = typeof reader.result === "string" ? reader.result : "";
      const parsed = parseImportFile(raw);
      if ("error" in parsed) setSuccessMessage(parsed.error);
      else setImporting(parsed);
    };
    reader.readAsText(file);
  };

  const applyPortfolio = (next: Portfolio) => {
    replaceAll(next.works);
    replaceCollections(next.collections);
    saveAbout(next.about);
    setAboutKey((k) => k + 1);
    setImporting(null);
  };

  const handleImportMerge = (incoming: Portfolio) => {
    const merged = mergePortfolios(portfolio(), incoming);
    applyPortfolio(merged);
    const skipped = incoming.works.length - merged.added;
    setSuccessMessage(
      `Added ${merged.added} ${merged.added === 1 ? "work" : "works"}` + (skipped ? `, ${skipped} already here` : "")
    );
  };

  const handleImportReplace = (incoming: Portfolio) => {
    applyPortfolio(incoming);
    setSuccessMessage("Backup restored");
  };

  const handleLoadSeed = async () => {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}creative-works-seed.json`);
      const parsed = parseImportFile(await res.text());
      if ("error" in parsed) setSuccessMessage(parsed.error);
      else handleImportMerge(parsed);
    } catch {
      setSuccessMessage("Couldn’t load the starter list");
    }
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <main id="main-content" className="app" tabIndex={-1}>
      <Header
        worksCount={works.length}
        onCollectionsClick={() => setCollectionsOpen(true)}
        onAddClick={handleAddClick}
        onBulkAddClick={() => setBulkOpen(true)}
        onExportClick={handleExport}
        onImportClick={handleImportClick}
        onLoadSeedClick={handleLoadSeed}
        onShareClick={() => setSharing(portfolio())}
      />

      <AboutSection key={aboutKey} />

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden-file-input"
        aria-hidden="true"
      />

      <WorkGrid
        works={works}
        collections={collections}
        filter={filter}
        onFilterChange={setFilter}
        search={search}
        onSearchChange={setSearch}
        sort={sort}
        onSortChange={setSort}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onSelect={setDetailWork}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onReorder={reorder}
      />

      {detailWork && (
        <WorkDetailModal
          work={detailWork}
          onClose={() => setDetailWork(null)}
          onEdit={(w) => {
            setDetailWork(null);
            setEditingWork(w);
            setFormOpen(true);
          }}
        />
      )}

      {collectionsOpen && (
        <CollectionModal
          collections={collections}
          onAdd={(name) => addCollection(name)}
          onRename={(id, name) => updateCollection(id, { name })}
          onDelete={(id) => removeCollection(id)}
          onClose={() => setCollectionsOpen(false)}
        />
      )}

      {formOpen && (
        <WorkForm
          key={editingWork?.id ?? "new"}
          work={editingWork}
          collections={collections}
          onSubmit={handleFormSubmit}
          onCancel={handleFormCancel}
          onCollectionChange={(workId, colId, add) => {
            if (workId) {
              if (add) addWorkToCollection(colId, workId);
              else removeWorkFromCollection(colId, workId);
            }
          }}
        />
      )}

      {bulkOpen && (
        <BulkLoadModal
          onImport={handleBulkImport}
          onCancel={() => setBulkOpen(false)}
        />
      )}

      {importing && (
        <ImportModal
          portfolio={importing}
          currentCount={works.length}
          onMerge={handleImportMerge}
          onReplace={handleImportReplace}
          onCancel={() => setImporting(null)}
        />
      )}

      {sharing && <ShareModal portfolio={sharing} onClose={() => setSharing(null)} />}

      {saveFailed && (
        <p className="save-warning" role="alert">
          This browser couldn’t save your last change. Use Export to keep a copy.
        </p>
      )}

      {confirmDelete && (
        <ConfirmModal
          title="Delete work?"
          message={`"${confirmDelete.title}" will be removed. You can undo for 5 seconds.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          variant="danger"
          onConfirm={handleDeleteConfirm}
          onCancel={handleDeleteCancel}
        />
      )}

      {deletedForToast && (
        <Toast
          message={`Deleted ${deletedForToast.title}. Undo?`}
          onUndo={handleUndo}
          onDismiss={handleToastDismiss}
          durationMs={5000}
        />
      )}

      {successMessage && (
        <Toast
          message={successMessage}
          onDismiss={() => setSuccessMessage(null)}
          durationMs={3500}
        />
      )}
    </main>
    </>
  );
}
