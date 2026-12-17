import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
function Site() {
  const [data, setData] = useState(),
    [id, setId] = useState(location.hash.slice(1)),
    [error, setError] = useState(false);
  useEffect(() => {
    const change = () => setId(location.hash.slice(1));
    window.addEventListener("hashchange", change);
    fetch("/published")
      .then((r) => r.json())
      .then((data) => {
        document.title = data.settings.name;
        setData(data);
      })
      .catch(() => setError(true));
    return () => window.removeEventListener("hashchange", change);
  }, []);
  if (!data) return <p>{error ? "Unable to load website." : "Loading…"}</p>;
  const { settings, posts } = data;
  return (
    <section className="site" style={{ "--accent": settings.color }}>
      <a href="/">
        <h1>{settings.name}</h1>
      </a>
      <p>{settings.description}</p>
      <div className={!id && settings.layout === "Grid" ? "grid" : ""}>
        {posts
          .filter((p) => !id || p.id === id)
          .sort((a, b) => b.time - a.time)
          .map((p) => (
            <article key={p.id} className="panel">
              {p.image && <img src={p.image} alt="" />}
              <div className="pad">
                <sub>{p.type}</sub>
                <a href={"#" + p.id}>
                  <h2>{p.title}</h2>
                </a>
                <div style={{ whiteSpace: "pre-wrap" }}>
                  {id ? p.body : p.body.slice(0, 110)}
                </div>
              </div>
            </article>
          ))}
      </div>
    </section>
  );
}
createRoot(document.getElementById("root")).render(<Site />);
