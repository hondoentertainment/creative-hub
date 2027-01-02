import type { CreativeWork } from "../types";
import { isWebUrl, linkLabel } from "./links";
import type { Portfolio } from "./portfolio";
import { readingTime } from "./reading";

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ENTITIES[c]);

const STYLE = `
:root{color-scheme:light dark;--bg:#fbfaf7;--ink:#1d1b18;--soft:#625c53;--line:#ddd7cc;--link:#7a2e1d}
@media(prefers-color-scheme:dark){:root{--bg:#171614;--ink:#eeeae2;--soft:#aaa397;--line:#3a3732;--link:#f0a58f}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:18px/1.65 Georgia,"Times New Roman",serif}
main{max-width:42rem;margin:0 auto;padding:3rem 1.25rem}
h1{font-size:clamp(2rem,7vw,3rem);line-height:1.1;margin:0 0 .75rem;overflow-wrap:anywhere}
h2{font-size:1rem;color:var(--soft);font-weight:400;font-style:italic;margin:3rem 0 0}
h3{font-size:1.3rem;line-height:1.3;margin:0;overflow-wrap:anywhere}
a{color:var(--link)}a:focus-visible{outline:2px solid;outline-offset:3px}
p{margin:.4rem 0}.soft{color:var(--soft);font-size:.9rem}
.photo{width:7rem;height:7rem;border-radius:50%;object-fit:cover}
ul{list-style:none;margin:0;padding:0}li{border-bottom:1px solid var(--line);padding:1.25rem 0}
.links a{display:inline-block;margin:.2rem 1rem .2rem 0}
.work{display:none}.work:target{display:block}body:has(.work:target) #home{display:none}
.text{white-space:pre-wrap;overflow-wrap:anywhere;margin-top:2rem}
@media print{.work{display:block;break-before:page}body:has(.work:target) #home{display:block}.back{display:none}}
`;

const allLinks = (work: CreativeWork) =>
  [...(work.driveUrl ? [{ label: linkLabel(work.driveUrl), url: work.driveUrl }] : []), ...(work.links ?? [])].filter((l) =>
    isWebUrl(l.url)
  );

const linkRow = (links: { label: string; url: string }[]) =>
  links.length
    ? `<p class="links">${links.map((l) => `<a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>`).join("")}</p>`
    : "";

/** The portfolio as one web page with no scripts, ready to put on any host or send as a file. */
export function buildSite(portfolio: Portfolio): string {
  const { about, collections } = portfolio;
  const works = [...portfolio.works].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const anchor = new Map(works.map((w, i) => [w.id, `work-${i + 1}`]));
  const name = about.name || "Creative works";

  const item = (w: CreativeWork) => `<li>
<h3>${w.text ? `<a href="#${anchor.get(w.id)}">${esc(w.title)}</a>` : esc(w.title)}</h3>
<p class="soft">${w.type}${w.text ? ` · ${readingTime(w.text)}` : ""}</p>
${w.description ? `<p>${esc(w.description)}</p>` : ""}${linkRow(allLinks(w))}</li>`;

  // Each work is listed once, under the first heading it fits.
  const listed = new Set<string>();
  const section = (heading: string, members: CreativeWork[]) => {
    const fresh = members.filter((w) => !listed.has(w.id));
    fresh.forEach((w) => listed.add(w.id));
    return fresh.length ? `<h2>${esc(heading)}</h2>\n<ul>${fresh.map(item).join("\n")}</ul>` : "";
  };
  const featured = section("Selected works", works.filter((w) => w.featured));
  const grouped = collections.map((c) => section(c.name, works.filter((w) => c.workIds.includes(w.id)))).join("\n");
  const rest = section(listed.size ? "More works" : "Works", works);

  const texts = works
    .filter((w) => w.text)
    .map(
      (w) => `<article class="work" id="${anchor.get(w.id)}">
<p class="back"><a href="#home">All works</a></p>
<h1>${esc(w.title)}</h1>
<p class="soft">${w.type} · ${readingTime(w.text!)}</p>
${w.description ? `<p>${esc(w.description)}</p>` : ""}
<div class="text">${esc(w.text!)}</div>
<p class="back"><a href="#home">All works</a></p>
</article>`
    )
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(name)}</title>
<meta name="description" content="${esc(about.bio || `Works by ${name}`)}">
<style>${STYLE}</style>
</head>
<body>
<main>
<div id="home">
${isWebUrl(about.photoUrl) ? `<img class="photo" src="${esc(about.photoUrl)}" alt="">` : ""}
<h1>${esc(name)}</h1>
${about.bio ? `<p>${esc(about.bio)}</p>` : ""}
${linkRow((about.links ?? []).filter((l) => isWebUrl(l.url)))}
${about.email ? `<p class="links"><a href="mailto:${esc(encodeURIComponent(about.email).replace("%40", "@"))}">${esc(about.email)}</a></p>` : ""}
${featured}
${grouped}
${rest}
</div>
${texts}
</main>
</body>
</html>
`;
}
