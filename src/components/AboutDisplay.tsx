import type { ReactNode } from "react";
import type { AboutData } from "../store/aboutStore";

export function AboutDisplay({ about, children }: { about: AboutData; children?: ReactNode }) {
  return (
    <div className="about-display">
      {about.photoUrl && (
        <img
          src={about.photoUrl}
          alt=""
          className="about-photo"
          width={80}
          height={80}
        />
      )}
      <div className="about-text">
        {about.name && <h2 className="about-name">{about.name}</h2>}
        {about.bio && <p className="about-bio">{about.bio}</p>}
        {about.email && (
          <a href={`mailto:${about.email}`} className="about-email">
            {about.email}
          </a>
        )}
        {about.links && about.links.length > 0 && (
          <div className="about-links">
            {about.links.map((l, i) => (
              <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" className="about-link">
                {l.label || l.url}
              </a>
            ))}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
