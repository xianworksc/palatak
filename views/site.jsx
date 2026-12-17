import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  Bookmark,
  ArrowRight,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock3,
  X,
  Compass,
} from "lucide-react";
const minutes = (p) =>
  Math.max(1, Math.ceil(p.body.split(/\s+/).length / 210)) + " min read";
function Site() {
  const [data, setData] = useState(),
    [page, setPage] = useState(location.hash.slice(1)),
    [error, setError] = useState(false),
    [slide, setSlide] = useState(0),
    [search, setSearch] = useState(false),
    [term, setTerm] = useState(""),
    [type, setType] = useState("All"),
    [saved, setSaved] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem("palatak-saved")) || [];
      } catch {
        return [];
      }
    });
  useEffect(() => {
    const change = () => {
      setPage(location.hash.slice(1));
      setSearch(false);
      setTerm("");
      setType("All");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    fetch("/published")
      .then((r) => r.json())
      .then((d) => {
        document.title = d.settings.name;
        d.posts.sort((a, b) => b.time - a.time);
        setData(d);
      })
      .catch(() => setError(true));
    return () => window.removeEventListener("hashchange", change);
  }, []);
  if (!data) return <p>{error ? "Unable to load website." : "Loading…"}</p>;
  const { settings: x, posts } = data,
    article = posts.find((p) => p.id === page),
    hero = posts[slide],
    home = !page && !search;
  function bookmark(p) {
    const marked = saved.includes(p.id);
    return (
      <button
        className="save"
        aria-label={marked ? "Remove bookmark" : "Save story"}
        aria-pressed={marked}
        onClick={() => {
          const next = marked
            ? saved.filter((k) => k !== p.id)
            : [...saved, p.id];
          setSaved(next);
          try {
            localStorage.setItem("palatak-saved", JSON.stringify(next));
          } catch {}
        }}
      >
        <Bookmark fill={marked ? "currentColor" : "none"} />
      </button>
    );
  }
  const items = posts.filter((p) =>
    home
      ? p !== hero
      : search
        ? (p.title + " " + p.body).toLowerCase().includes(term.toLowerCase())
        : page === "saved"
          ? saved.includes(p.id)
          : type === "All" || type === p.type,
  );
  return (
    <div className="wrap" style={{ "--accent": x.color }}>
      <header>
        <a className="brand" href="/">
          <img src="/mark.svg" alt="" />
          {x.name}
        </a>
        <nav>
          {[
            ["", "Home"],
            ["stories", "Stories"],
            ["about", "About"],
          ].map(([k, label]) => (
            <a
              key={k}
              className={!search && page === k ? "current" : ""}
              href={k ? "#" + k : "/"}
              onClick={() => setSearch(false)}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="tools">
          <button
            aria-label="Search stories"
            onClick={() => setSearch(!search)}
          >
            {search ? <X /> : <Search />}
          </button>
          <a className="saved" href="#saved" onClick={() => setSearch(false)}>
            <Bookmark />
            Saved{saved.length ? " · " + saved.length : ""}
          </a>
        </div>
      </header>
      {home && (
        <section className="hero">
          <img src={hero?.image || "/terraces.jpg"} alt="" />
          <div className="copy">
            <small>
              <i />
              {hero ? "Featured story" : "Welcome"}
            </small>
            <h1>{hero?.title || x.name}</h1>
            {hero ? (
              <>
                <div className="meta">
                  {hero.type}
                  <span>•</span>
                  <Clock3 />
                  {minutes(hero)}
                </div>
                <a className="read" href={"#" + hero.id}>
                  Read story <ArrowRight />
                </a>
              </>
            ) : (
              <p>{x.description}</p>
            )}
          </div>
          {posts.length > 1 && (
            <div className="pager">
              <div className="dots">
                {posts.map((p, i) => (
                  <button
                    key={p.id}
                    aria-label={"Story " + (i + 1)}
                    className={i === slide ? "on" : ""}
                    onClick={() => setSlide(i)}
                  />
                ))}
              </div>
              {[-1, 1].map((n) => (
                <button
                  key={n}
                  aria-label={n === 1 ? "Next story" : "Previous story"}
                  onClick={() =>
                    setSlide((slide + n + posts.length) % posts.length)
                  }
                >
                  {n === 1 ? <ChevronRight /> : <ChevronLeft />}
                </button>
              ))}
            </div>
          )}
        </section>
      )}
      {!search && (article || page === "about") ? (
        <article>
          <a href="/">
            <ArrowLeft /> Home
          </a>
          <h1>{article?.title || "About " + x.name}</h1>
          {article && bookmark(article)}
          <img src={article?.image || "/terraces.jpg"} alt="" />
          <p>{article?.body || x.description}</p>
        </article>
      ) : (
        <>
          {search && (
            <input
              autoFocus
              placeholder="Search stories…"
              value={term}
              onChange={(ev) => setTerm(ev.target.value)}
            />
          )}
          {(posts.length > 0 || !home) && (
            <div className="heading">
              <h2>
                {home
                  ? "Latest stories"
                  : search
                    ? "Search results"
                    : page === "saved"
                      ? "Saved stories"
                      : "All stories"}
              </h2>
              {home && (
                <a href="#stories">
                  View all stories <ArrowRight />
                </a>
              )}
            </div>
          )}
          {page === "stories" && !search && (
            <div className="filters">
              {["All", ...new Set(posts.map((p) => p.type))].map((k) => (
                <button
                  key={k}
                  className={type === k ? "selected" : ""}
                  onClick={() => setType(k)}
                >
                  {k}
                </button>
              ))}
            </div>
          )}
          <div className={x.layout === "Grid" ? "grid" : "list"}>
            {items.map((p) => (
              <section className="card" key={p.id}>
                <a href={"#" + p.id}>
                  <img src={p.image || "/terraces.jpg"} alt="" />
                  <small>{p.type}</small>
                  <h3>{p.title}</h3>
                  <div className="meta">
                    <Clock3 />
                    {minutes(p)}
                  </div>
                </a>
                {bookmark(p)}
              </section>
            ))}
          </div>
          {!items.length && !home && <p>No stories here yet.</p>}
        </>
      )}
      <footer>
        <Compass />
        {x.description}
      </footer>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<Site />);
