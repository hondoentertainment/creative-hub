import { useEffect, useState } from "react";
import { Home } from "./pages/Home";
import { SharedPortfolio } from "./pages/SharedPortfolio";
import { isShareHash } from "./utils/portfolio";
import "./App.css";

export default function App() {
  const [hash, setHash] = useState(() => window.location.hash);

  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  if (isShareHash(hash)) return <SharedPortfolio key={hash} hash={hash} />;
  // Share links made before portfolios travelled in the link held nothing to show.
  if (new URLSearchParams(window.location.search).has("public")) {
    return (
      <main className="app">
        <header className="header">
          <h1 className="header-title">This is an old share link</h1>
          <p className="header-subtitle">
            It holds no works. Ask for a new link, or <a href={window.location.pathname}>open your own hub</a>.
          </p>
        </header>
      </main>
    );
  }
  return <Home />;
}
