import { useEffect, useState } from "react";
import { useFocusTrap } from "../hooks/useFocusTrap";
import type { Portfolio } from "../utils/portfolio";
import { encodeShareHash } from "../utils/portfolio";

interface ShareModalProps {
  portfolio: Portfolio;
  onClose: () => void;
}

/** Some mail and chat apps cut addresses longer than this. */
const LONG_LINK = 8000;

export function ShareModal({ portfolio, onClose }: ShareModalProps) {
  const featured = portfolio.works.filter((w) => w.featured);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const contentRef = useFocusTrap<HTMLDivElement>(true);
  const count = featuredOnly ? featured.length : portfolio.works.length;

  useEffect(() => {
    let live = true;
    const works = featuredOnly ? portfolio.works.filter((w) => w.featured) : portfolio.works;
    encodeShareHash({ ...portfolio, works })
      .then((hash) => live && setLink(`${window.location.origin}${window.location.pathname}${hash}`))
      .catch(() => live && setNote("This browser can’t make share links. Use Export and send the file."));
    return () => {
      live = false;
    };
  }, [portfolio, featuredOnly]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setNote("Link copied");
    } catch {
      setNote("Couldn’t copy. Select the link and copy it.");
    }
  };

  return (
    <div
      className="form-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div ref={contentRef} className="work-form">
        <h2 id="share-title" className="form-title">Share your portfolio</h2>
        <p className="form-hint">
          The link holds a copy of {count} {count === 1 ? "work" : "works"} and your profile as they are now. Anyone
          with the link can see them, and later changes need a new link.
        </p>
        {featured.length > 0 && (
          <div className="form-field form-field-checkbox">
            <label>
              <input type="checkbox" checked={featuredOnly} onChange={(e) => setFeaturedOnly(e.target.checked)} />
              Featured works only
            </label>
          </div>
        )}
        <div className="form-field">
          <label htmlFor="share-link">Link</label>
          <input id="share-link" type="text" readOnly value={link} onFocus={(e) => e.target.select()} />
        </div>
        {link.length > LONG_LINK && (
          <p className="form-hint">This link is long, and some apps may cut it. Sharing fewer works makes it shorter.</p>
        )}
        <p className="form-hint" role="status">{note}</p>
        <div className="form-actions">
          <button type="button" className="form-btn form-btn-cancel" onClick={onClose}>Close</button>
          <button type="button" className="form-btn form-btn-submit" onClick={copy} disabled={!link}>Copy link</button>
        </div>
      </div>
    </div>
  );
}
