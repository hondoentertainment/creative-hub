import { useEffect } from "react";
import type { Portfolio } from "../utils/portfolio";
import { useFocusTrap } from "../hooks/useFocusTrap";

interface ImportModalProps {
  portfolio: Portfolio;
  currentCount: number;
  onMerge: (portfolio: Portfolio) => void;
  onReplace: (portfolio: Portfolio) => void;
  onCancel: () => void;
}

export function ImportModal({
  portfolio,
  currentCount,
  onMerge,
  onReplace,
  onCancel,
}: ImportModalProps) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onCancel]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onCancel();
  };

  const contentRef = useFocusTrap<HTMLDivElement>(true);

  const { works, collections } = portfolio;

  return (
    <div
      className="form-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      onClick={handleBackdropClick}
    >
      <div
        ref={contentRef}
        className="work-form"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="import-modal-title" className="form-title">
          Import Backup
        </h2>
        <p className="import-summary">
          Found {works.length} work{works.length !== 1 ? "s" : ""} {collections.length > 0 && ` and ${collections.length} collection${collections.length !== 1 ? "s" : ""}`} in the file.
        </p>
        <div className="form-actions form-actions-stack">
          <button
            type="button"
            className="form-btn form-btn-submit"
            onClick={() => onReplace(portfolio)}
          >
            {currentCount > 0 ? `Replace all ${currentCount} works here` : "Import"}
          </button>
          <button
            type="button"
            className="form-btn form-btn-secondary"
            onClick={() => onMerge(portfolio)}
          >
            Add to what’s here
          </button>
          <button type="button" className="form-btn form-btn-cancel" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
