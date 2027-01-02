import { useEffect, useState } from "react";
import { useFocusTrap } from "../hooks/useFocusTrap";
import type { Portfolio } from "../utils/portfolio";
import { encodeShareHash } from "../utils/portfolio";
import { downloadFile } from "../utils/download";
import { buildSite } from "../utils/site";

interface ShareModalProps {
  portfolio: Portfolio;
  onClose: () => void;
}

/** Some mail and chat apps cut addresses longer than this. */
const LONG_LINK = 8000;
/** Up to here, full texts fit in a link most apps leave whole. */
const SHORT_TEXTS = 10_000;

export function ShareModal({ portfolio, onClose }: ShareModalProps) {
  const featured = portfolio.works.filter((w) => w.featured);
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const textLength = portfolio.works.reduce((sum, w) => sum + (w.text?.length ?? 0), 0);
  const [withTexts, setWithTexts] = useState(textLength <= SHORT_TEXTS);
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const contentRef = useFocusTrap<HTMLDivElement>(true);
  const count = featuredOnly ? featured.length : portfolio.works.length;

  useEffect(() => {
    let live = true;
    const works = (featuredOnly ? portfolio.works.filter((w) => w.featured) : portfolio.works).map((w) =>
      withTexts ? w : { ...w, text: undefined }
    );
    encodeShareHash({ ...portfolio, works })
      .then((hash) => live && setLink(`${window.location.origin}${window.location.pathname}${hash}`))
      .catch(() => live && setNote("This browser can’t make share links. Use Export and send the file."));
    return () => {
      live = false;
    };
  }, [portfolio, featuredOnly, withTexts]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const downloadSite = () => {
    const works = featuredOnly ? featured : portfolio.works;
    downloadFile("index.html", "text/html", buildSite({ ...portfolio, works }));
    setNote("Website saved as index.html");
  };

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
        {textLength > 0 && (
          <div className="form-field form-field-checkbox">
            <label>
              <input type="checkbox" checked={withTexts} onChange={(e) => setWithTexts(e.target.checked)} />
              Put the full texts in the link
            </label>
          </div>
        )}
        <div className="form-field">
          <label htmlFor="share-link">Link</label>
          <input id="share-link" type="text" readOnly value={link} onFocus={(e) => e.target.select()} />
        </div>
        {link.length > LONG_LINK && (
          <p className="form-hint">This link is long, and some apps may cut it. {withTexts && textLength > SHORT_TEXTS ? "Leave out the full texts, or send the website instead." : "Sharing fewer works makes it shorter."}</p>
        )}
        <div className="form-field">
          <span className="form-field-title">Website</span>
          <p className="form-hint">
            One file with your profile, works and full texts. It has no scripts, so you can open it, send it, print it or
            put it on any web host.
          </p>
          <button type="button" className="form-btn form-btn-ghost" onClick={downloadSite}>Download website</button>
        </div>
        <p className="form-hint" role="status">{note}</p>
        <div className="form-actions">
          <button type="button" className="form-btn form-btn-cancel" onClick={onClose}>Close</button>
          <button type="button" className="form-btn form-btn-submit" onClick={copy} disabled={!link}>Copy link</button>
        </div>
      </div>
    </div>
  );
}
