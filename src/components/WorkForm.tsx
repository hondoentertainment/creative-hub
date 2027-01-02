import { useState, useEffect } from "react";
import type { CreativeWork, WorkType, WorkLink } from "../types";
import { WORK_TYPES } from "../types";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { isWebUrl } from "../utils/links";
import { MAX_TEXT, cleanText, countWords } from "../utils/reading";

interface WorkFormProps {
  work?: CreativeWork | null;
  collections?: { id: string; name: string; workIds: string[] }[];
  onSubmit: (data: Omit<CreativeWork, "id" | "createdAt">) => void;
  onCancel: () => void;
  onCollectionChange?: (workId: string | null, collectionId: string, add: boolean) => void;
}

function collectionIdsForWork(
  work: CreativeWork | null | undefined,
  collections: { id: string; workIds: string[] }[]
): string[] {
  if (!work) return [];
  return collections.filter((c) => c.workIds.includes(work.id)).map((c) => c.id);
}

export function WorkForm({
  work,
  collections = [],
  onSubmit,
  onCancel,
  onCollectionChange,
}: WorkFormProps) {
  const [title, setTitle] = useState(work?.title ?? "");
  const [description, setDescription] = useState(work?.description ?? "");
  const [text, setText] = useState(work?.text ?? "");
  const [type, setType] = useState<WorkType>(work?.type ?? "Other");
  const [driveUrl, setDriveUrl] = useState(work?.driveUrl ?? "");
  const [links, setLinks] = useState<WorkLink[]>(work?.links ?? []);
  const [thumbnailUrl, setThumbnailUrl] = useState(work?.thumbnailUrl ?? "");
  const [featured, setFeatured] = useState(work?.featured ?? false);
  const [tags, setTags] = useState<string[]>(work?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [collectionIds, setCollectionIds] = useState<string[]>(() =>
    collectionIdsForWork(work, collections)
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isEditing = !!work;

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onCancel]);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = "Title is required";
    if (driveUrl.trim() && !isWebUrl(driveUrl)) {
      next.driveUrl = "Use a full link that starts with https://";
    }
    if (links.some((l) => l.url.trim() && !isWebUrl(l.url))) {
      next.links = "Additional links must start with https://";
    }
    if (text.length > MAX_TEXT) {
      next.text = `Too long by ${(text.length - MAX_TEXT).toLocaleString()} characters. Link to the full work, or split it in parts.`;
    }
    if (thumbnailUrl.trim() && !isWebUrl(thumbnailUrl)) {
      next.thumbnailUrl = "Please enter a valid URL";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    const validLinks = links
      .map((l) => ({ label: l.label.trim(), url: l.url.trim() }))
      .filter((l) => l.url)
      .map((l) => ({ ...l, label: l.label || l.url }));
    onSubmit({
      title: title.trim(),
      description: description.trim() || undefined,
      type,
      text: cleanText(text),
      driveUrl: driveUrl.trim(),
      links: validLinks.length > 0 ? validLinks : undefined,
      thumbnailUrl: thumbnailUrl.trim() || undefined,
      featured,
      tags: tags.length > 0 ? tags : undefined,
    });
  };

  const loadText = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const content = await file.text();
    if (content.includes("\0")) {
      setErrors((prev) => ({ ...prev, text: "That isn’t a plain text file. Copy the words from your document and paste them here." }));
      return;
    }
    setText(content);
    setErrors((prev) => ({ ...prev, text: "" }));
    if (!title.trim()) setTitle(file.name.replace(/\.[^.]+$/, ""));
  };

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t)) setTags((prev) => [...prev, t]);
    setTagInput("");
  };
  const removeTag = (t: string) => setTags((prev) => prev.filter((x) => x !== t));
  const toggleCollection = (colId: string) => {
    const inCol = collectionIds.includes(colId);
    if (work && onCollectionChange) onCollectionChange(work.id, colId, !inCol);
    setCollectionIds((prev) =>
      inCol ? prev.filter((id) => id !== colId) : [...prev, colId]
    );
  };

  const addLink = () => setLinks((prev) => [...prev, { label: "", url: "" }]);
  const updateLink = (i: number, field: "label" | "url", value: string) => {
    setLinks((prev) => prev.map((l, j) => (j === i ? { ...l, [field]: value } : l)));
  };
  const removeLink = (i: number) => setLinks((prev) => prev.filter((_, j) => j !== i));

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onCancel();
  };

  const formRef = useFocusTrap<HTMLFormElement>(true);

  return (
    <div
      className="form-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="form-title"
      onClick={handleBackdropClick}
    >
      <form ref={formRef} className="work-form" onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}>
        <h2 id="form-title" className="form-title">
          {isEditing ? "Edit Work" : "Add Work"}
        </h2>

        <div className="form-field">
          <label htmlFor="work-title">Title *</label>
          <input
            id="work-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Short story: The Lighthouse"
            autoFocus
            aria-invalid={!!errors.title}
            aria-describedby={errors.title ? "title-error" : undefined}
          />
          {errors.title && (
            <span id="title-error" className="form-error" role="alert">
              {errors.title}
            </span>
          )}
        </div>

        <div className="form-field form-field-checkbox">
          <label>
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            Featured
          </label>
        </div>

        <div className="form-field">
          <label>Tags</label>
          <div className="form-tags-wrap">
            {tags.map((t) => (
              <span key={t} className="form-tag">
                {t}
                <button type="button" onClick={() => removeTag(t)} aria-label={`Remove ${t}`}>
                  ×
                </button>
              </span>
            ))}
            <input
              type="text"
              placeholder="Add tag..."
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
              className="form-tag-input"
            />
            <button type="button" className="form-btn form-btn-ghost" onClick={addTag}>
              Add
            </button>
          </div>
        </div>

        {collections.length > 0 && work && (
          <div className="form-field">
            <label>Collections</label>
            <div className="form-collections-wrap">
              {collections.map((c) => (
                <label key={c.id} className="form-collection-item">
                  <input
                    type="checkbox"
                    checked={collectionIds.includes(c.id)}
                    onChange={() => toggleCollection(c.id)}
                  />
                  {c.name}
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="form-field">
          <label htmlFor="work-type">Type</label>
          <select
            id="work-type"
            value={type}
            onChange={(e) => setType(e.target.value as WorkType)}
          >
            {WORK_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="work-drive-url">Link</label>
          <input
            id="work-drive-url"
            type="url"
            value={driveUrl}
            onChange={(e) => setDriveUrl(e.target.value)}
            placeholder="https://… (Drive, YouTube, your site)"
            aria-invalid={!!errors.driveUrl}
            aria-describedby={errors.driveUrl ? "drive-error" : undefined}
          />
          {errors.driveUrl && (
            <span id="drive-error" className="form-error" role="alert">
              {errors.driveUrl}
            </span>
          )}
        </div>

        <div className="form-field">
          <label>Additional links</label>
          {links.map((link, i) => (
            <div key={i} className="form-link-row">
              <input
                type="text"
                placeholder="Label (e.g. Live site)"
                value={link.label}
                onChange={(e) => updateLink(i, "label", e.target.value)}
                className="form-link-label"
              />
              <input
                type="url"
                placeholder="URL"
                value={link.url}
                onChange={(e) => updateLink(i, "url", e.target.value)}
                className="form-link-url"
              />
              <button
                type="button"
                className="form-link-remove"
                onClick={() => removeLink(i)}
                aria-label="Remove link"
              >
                ×
              </button>
            </div>
          ))}
          <button type="button" className="form-btn form-btn-ghost form-btn-add-link" onClick={addLink}>
            + Add link
          </button>
          {errors.links && <span className="form-error" role="alert">{errors.links}</span>}
        </div>

        <div className="form-field">
          <label htmlFor="work-desc">Description</label>
          <textarea
            id="work-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief description of the work..."
            rows={3}
          />
        </div>

        <div className="form-field">
          <label htmlFor="work-text">Full text</label>
          <textarea
            id="work-text"
            className="form-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste the poem, story or script to read it here. Line breaks and indents are kept."
            rows={8}
            aria-invalid={!!errors.text}
            aria-describedby="text-note"
          />
          <span id="text-note" className={errors.text ? "form-error" : "form-hint"} role={errors.text ? "alert" : undefined}>
            {errors.text || (text.trim() ? `${countWords(text).toLocaleString()} words` : "Optional")}
          </span>
          <label className="form-btn form-btn-ghost form-file">
            Load a text file
            <input type="file" accept=".txt,.md,.fountain,text/plain,text/markdown" onChange={loadText} />
          </label>
        </div>

        <div className="form-field">
          <label htmlFor="work-thumb">Thumbnail URL</label>
          <input
            id="work-thumb"
            type="url"
            value={thumbnailUrl}
            onChange={(e) => setThumbnailUrl(e.target.value)}
            onBlur={() => {
            if (!thumbnailUrl.trim()) {
              setErrors((prev) => {
                const next = { ...prev };
                delete next.thumbnailUrl;
                return next;
              });
            } else {
              setErrors((prev) => ({
                ...prev,
                thumbnailUrl: isWebUrl(thumbnailUrl) ? "" : "Please enter a valid URL",
              }));
            }
          }}
            placeholder="https://..."
            aria-invalid={!!errors.thumbnailUrl}
            aria-describedby={errors.thumbnailUrl ? "thumb-error" : undefined}
          />
          {errors.thumbnailUrl && (
            <span id="thumb-error" className="form-error" role="alert">
              {errors.thumbnailUrl}
            </span>
          )}
        </div>

        <div className="form-actions">
          <button type="button" className="form-btn form-btn-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="form-btn form-btn-submit">
            {isEditing ? "Save Changes" : "Add Work"}
          </button>
        </div>
      </form>
    </div>
  );
}
