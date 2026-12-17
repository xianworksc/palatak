import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Files,
  Images,
  History,
  Users,
  ShieldCheck,
  Settings as Gear,
  LogOut,
  Menu,
  House,
  ExternalLink,
  Bell,
  Plus,
  ArrowRight,
  Pencil,
  Trash2,
  CircleCheck,
  FilePenLine,
  Image,
  FileText,
  Ellipsis,
} from "lucide-react";
import { Login, Settings, Editor } from "./forms";
function Avatar({ name }) {
  return (
    <b title={name} className={"avatar a" + (name.charCodeAt(0) % 5)}>
      {name
        .split(" ")
        .map((x) => x[0])
        .join("")
        .slice(0, 2)}
    </b>
  );
}
function time(t) {
  const n = Math.floor((Date.now() - t) / 60000);
  return n < 1
    ? "Just now"
    : n < 60
      ? n + " min ago"
      : n < 1440
        ? Math.floor(n / 60) + "h ago"
        : Math.floor(n / 1440) + "d ago";
}
function Head({ title, open }) {
  return (
    <div className="row">
      <h2>{title}</h2>
      <div className="push" />
      <button className="link" onClick={open}>
        <ArrowRight />
        View all
      </button>
    </div>
  );
}
function Activity({ items }) {
  return items.length ? (
    items.map((x, i) => (
      <div key={i} className="event">
        <Avatar name={x.name} />
        <div>
          <b>{x.name}</b> {x.action}
          <br />
          {x.title}
          <sub>{time(x.time)}</sub>
        </div>
      </div>
    ))
  ) : (
    <p className="pad">No activity yet.</p>
  );
}
function Table({ posts, users, edit }) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {["Title", "Status", "Author", "Updated", ""].map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {posts.map((p) => (
            <tr key={p.id} onClick={() => edit("post", p)}>
              <td>
                <div className="row">
                  {p.image ? <img src={p.image} alt="" /> : <FileText />}
                  <div>
                    {p.title}
                    <sub>{p.type}</sub>
                  </div>
                </div>
              </td>
              <td>
                <mark className={p.status.split(" ")[0]}>
                  ● &nbsp;{p.status}
                </mark>
              </td>
              <td>
                <Avatar name={users.find((u) => u.id === p.author).name} />
              </td>
              <td>{time(p.time)}</td>
              <td>
                <Ellipsis />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!posts.length && <p className="pad">No content yet.</p>}
    </div>
  );
}
function Stats({ posts, media, go }) {
  return (
    <div className="stats">
      {[
        ["Total content", Files, "", "#744be8"],
        ["Published", CircleCheck, "Published", "#0ba77a"],
        ["Drafts", FilePenLine, "Draft", "#ed9417"],
        ["Media files", Image, "", "#3983ef"],
      ].map(([label, Icon, status, color], i) => (
        <button
          key={label}
          className="panel"
          style={{ "--c": color }}
          onClick={() => go(i === 3 ? "Media" : "Content", status)}
        >
          <em>
            <Icon />
          </em>
          {label}
          <strong>
            {i === 3
              ? media.length
              : posts.filter((p) => !status || p.status === status).length}
          </strong>
          <svg className="spark" viewBox="0 0 100 36" aria-hidden="true">
            <path
              d={
                [
                  "M0 27 Q10 27 16 20 T32 22 T49 15 T65 16 T82 10 L100 3",
                  "M0 27 Q9 30 20 16 T40 19 T60 13 T78 12 L100 2",
                  "M0 27 L12 21 Q20 14 30 22 T48 19 T68 20 T86 15 L100 10",
                  "M0 27 Q10 29 21 20 T38 21 T55 14 T74 13 L100 4",
                ][i]
              }
              stroke={color}
              fill="none"
            />
          </svg>
        </button>
      ))}
    </div>
  );
}
function Media({ s, can, api, remove }) {
  function upload(f) {
    if (!f) return;
    if (f.size > 2000000) return alert("Maximum 2 MB");
    const reader = new FileReader();
    reader.onload = () =>
      api({ op: "media", title: f.name, url: reader.result });
    reader.readAsDataURL(f);
  }
  return (
    <>
      {can("Media") && (
        <label>
          Upload image (max 2 MB)
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(ev) => upload(ev.target.files[0])}
          />
        </label>
      )}
      <div className="grid">
        {s.media.map((m) => (
          <article key={m.id} className="panel">
            <img src={m.url} alt="" />
            <div className="row">
              {m.name}
              {can("Delete") && can("Media") && (
                <button
                  aria-label="Delete"
                  onClick={() => remove("remove", m.id)}
                >
                  <Trash2 />
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
function Accounts({ s, edit, users }) {
  const op = users ? "user" : "role";
  return (
    <>
      <button className="primary" onClick={() => edit(op)}>
        <Plus />
        Add {op}
      </button>
      <article className="panel">
        {(users ? s.users : Object.keys(s.roles).map((name) => ({ name }))).map(
          (x) => (
            <div key={x.id || x.name} className="row item">
              {users ? (
                <>
                  <Avatar name={x.name} />
                  {x.name} · {x.email} · {x.role}
                  {!x.active && " (inactive)"}
                </>
              ) : (
                <>
                  {x.name} — {s.roles[x.name].join(", ")}
                </>
              )}
              <div className="push" />
              {(users || x.name !== "Admin") && (
                <button aria-label="Edit" onClick={() => edit(op, x)}>
                  <Pencil />
                </button>
              )}
            </div>
          ),
        )}
      </article>
    </>
  );
}
function App() {
  const [s, setData] = useState(null),
    [page, setPage] = useState("Dashboard"),
    [filter, setFilter] = useState(""),
    [query, setQuery] = useState(""),
    [modal, setModal] = useState(null),
    [menu, setMenu] = useState(false);
  function go(p, f = "") {
    setPage(p);
    setFilter(f);
    setQuery("");
    setMenu(false);
  }
  async function api(body) {
    try {
      const r = await fetch(
        "/api",
        body
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json", "X-CMS": "1" },
              body: JSON.stringify(body),
            }
          : {},
      );
      const data = await r.json();
      if (data.error) return alert(data.error);
      if (!data.me) go("Dashboard");
      setModal(null);
      setData(data);
    } catch {
      alert("Request failed. Check connection or upload size.");
    }
  }
  useEffect(() => {
    api();
  }, []);
  if (!s) return <p>Loading…</p>;
  if (!s.me) return <Login api={api} demo={s.demo} />;
  const u = s.users.find((x) => x.id === s.me),
    can = (p) => s.roles[u.role].includes(p),
    dash = page === "Dashboard",
    edit = (op, x) => setModal({ op, x }),
    remove = (op, id) => {
      if (confirm("Permanently delete this item?")) api({ op, id });
    },
    posts = [...s.posts].sort((a, b) => b.time - a.time);
  const nav = {
    Dashboard: LayoutDashboard,
    Content: Files,
    Media: Images,
    Activity: History,
    ...(can("Users") && { Users }),
    ...(u.role === "Admin" && { Roles: ShieldCheck }),
    ...(can("Design") && { Settings: Gear }),
  };
  return (
    <div style={{ "--accent": s.settings.color }}>
      <aside className={menu ? "open" : ""}>
        <button className="mobile" onClick={() => setMenu(false)}>
          Close menu
        </button>
        <strong>
          <em>
            <img src="/mark.svg" width="34" alt="" />
          </em>
          {s.settings.name}
        </strong>
        {Object.entries(nav).map(([name, Icon], i) => (
          <React.Fragment key={name}>
            {(i === 0 || i === 4) && (
              <small>{i ? "MANAGEMENT" : "WORKSPACE"}</small>
            )}
            <button
              className={page === name ? "active" : ""}
              onClick={() => go(name)}
            >
              <Icon />
              {name}
            </button>
          </React.Fragment>
        ))}
        <footer>
          <Avatar name={u.name} />
          <div>
            {u.name}
            <sub>{u.role}</sub>
          </div>
          <button aria-label="Sign out" onClick={() => api({ op: "logout" })}>
            <LogOut />
          </button>
        </footer>
      </aside>
      <main>
        <header>
          <button className="mobile" onClick={() => setMenu(true)}>
            <Menu />
          </button>
          <span>
            <House /> / {page}
          </span>
          <div className="push" />
          <button
            className="outline"
            onClick={() => window.open("/", "_blank", "noopener")}
          >
            <ExternalLink />
            View site
          </button>
          <button aria-label="Activity" onClick={() => go("Activity")}>
            <Bell />
          </button>
          <Avatar name={u.name} />
        </header>
        <section>
          <div className="row">
            <div>
              <h1>{page}</h1>
              {dash && (
                <p>
                  Welcome back, {u.name.split(" ")[0]}! Here's what's happening
                  today.
                </p>
              )}
            </div>
            <div className="push" />
            {(dash || page === "Content") && can("Write") && (
              <button className="primary" onClick={() => edit("post")}>
                <Plus />
                New content
              </button>
            )}
          </div>
          {dash && (
            <>
              <Stats posts={posts} media={s.media} go={go} />
              <div className="columns">
                <article className="panel">
                  <Head title="Recent content" open={() => go("Content")} />
                  <Table
                    posts={posts.slice(0, 5)}
                    users={s.users}
                    edit={edit}
                  />
                </article>
                <article className="panel">
                  <Head title="Recent activity" open={() => go("Activity")} />
                  <Activity items={s.activity.slice(0, 5)} />
                </article>
              </div>
            </>
          )}
          {page === "Content" && (
            <>
              <div className="row tools">
                <input
                  placeholder="Search content…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="">All statuses</option>
                  {["Published", "Draft", "In review"].map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </div>
              <article className="panel">
                <Table
                  posts={posts.filter(
                    (p) =>
                      (!filter || filter === p.status) &&
                      p.title.toLowerCase().includes(query.toLowerCase()),
                  )}
                  users={s.users}
                  edit={edit}
                />
              </article>
            </>
          )}
          {page === "Activity" && (
            <article className="panel">
              <Activity items={s.activity} />
            </article>
          )}
          {page === "Media" && <Media {...{ s, api, can, remove }} />}
          {(page === "Users" || page === "Roles") && (
            <Accounts s={s} edit={edit} users={page === "Users"} />
          )}
          {page === "Settings" && <Settings x={s.settings} api={api} />}
        </section>
      </main>
      {modal && (
        <Editor
          {...{ modal, s, api, can, remove }}
          close={() => setModal(null)}
        />
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
