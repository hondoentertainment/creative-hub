import { useEffect, useState } from "react";
import type { CreativeWork, SortOption, ViewMode, WorkFilter } from "../types";
import { AboutDisplay } from "../components/AboutDisplay";
import { WorkDetailModal } from "../components/WorkDetailModal";
import { WorkGrid } from "../components/WorkGrid";
import type { Portfolio } from "../utils/portfolio";
import { decodeShareHash } from "../utils/portfolio";

/** What a visitor sees from a share link. It never reads or changes the visitor's own works. */
export function SharedPortfolio({ hash }: { hash: string }) {
  const [portfolio, setPortfolio] = useState<Portfolio | null | undefined>(undefined);
  const [filter, setFilter] = useState<WorkFilter>("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [detail, setDetail] = useState<CreativeWork | null>(null);

  useEffect(() => {
    let live = true;
    decodeShareHash(hash).then((result) => live && setPortfolio(result));
    return () => {
      live = false;
    };
  }, [hash]);

  if (portfolio === undefined) return <main className="app" aria-busy="true" />;
  if (portfolio === null) {
    return (
      <main className="app">
        <header className="header">
          <h1 className="header-title">This link is incomplete</h1>
          <p className="header-subtitle">Part of the address may have been cut off. Ask for a new link.</p>
        </header>
      </main>
    );
  }

  const { works, collections, about } = portfolio;
  return (
    <main className="app">
      <header className="header">
        <span className="header-kicker">Portfolio</span>
        <h1 className="header-title">{about.name ?? "Creative works"}</h1>
        <p className="header-subtitle">{works.length} {works.length === 1 ? "work" : "works"}</p>
      </header>
      {(about.bio || about.photoUrl || about.email || about.links) && (
        <section className="about-section" aria-label="About">
          <AboutDisplay about={{ ...about, name: undefined }} />
        </section>
      )}
      <WorkGrid
        works={works}
        collections={collections}
        isPublicView
        filter={filter}
        onFilterChange={setFilter}
        search={search}
        onSearchChange={setSearch}
        sort={sort}
        onSortChange={setSort}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        onSelect={setDetail}
      />
      {detail && <WorkDetailModal work={detail} isPublicView onClose={() => setDetail(null)} />}
    </main>
  );
}
