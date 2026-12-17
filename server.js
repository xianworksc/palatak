if (require.main === module && require("node:fs").existsSync(".env"))
  process.loadEnvFile();
const express = require("express"),
  crypto = require("node:crypto"),
  fs = require("fs"),
  { DatabaseSync } = require("node:sqlite");
fs.mkdirSync("data", { recursive: true });
const demo = process.env.DEMO === "1",
  db = new DatabaseSync(`data/${demo ? "demo" : "cms"}.db`),
  app = express();
db.exec("create table if not exists state(id integer primary key,json text)");
const id = () => crypto.randomUUID(),
  hash = (password, salt) =>
    crypto.scryptSync(password, salt, 64).toString("hex");
const permissions = ["Write", "Publish", "Delete", "Media", "Users", "Design"];
function seed(password) {
  let now = Date.now();
  let users = ["Alex Morgan", "Sarah Chen", "James Wilson", "Mia Davis"]
    .slice(0, demo ? 4 : 1)
    .map((name, i) => ({
      id: id(),
      name,
      email: name.split(" ")[0].toLowerCase() + "@example.com",
      role: ["Admin", "Editor", "Author", "Editor"][i],
      active: !i,
    }));
  let a = users[0];
  a.email = process.env.ADMIN_EMAIL || "admin@example.com";
  a.hash = hash(password, a.id);
  let media = ["Alpine", "Dunes", "Forest", "Coast", "Sunset", "Peaks"]
    .slice(0, demo ? 6 : 0)
    .map((name, i) => ({ id: id(), name, url: `/${i}.svg` }));
  let posts = media.map((m, i) => ({
    id: id(),
    title: [
      "A guide to slow travel",
      "About our studio",
      "Designing with nature",
      "The coastal collection",
      "Finding the perfect light",
      "Beyond the summit",
    ][i],
    type: ["Post", "Page", "Post", "Page", "Post", "Post"][i],
    status: [
      "Published",
      "Draft",
      "Published",
      "In review",
      "Published",
      "Draft",
    ][i],
    author: users[[1, 0, 2, 3, 1, 0][i]].id,
    image: m.url,
    body:
      "A field journal from " +
      m.name +
      ". Explore the places, people and ideas behind our work.",
    time: now - [5, 24, 60, 120, 300, 1440][i] * 60000,
  }));
  return {
    users,
    posts,
    media,
    roles: {
      Admin: permissions,
      Editor: permissions.slice(0, 4),
      Author: ["Write", "Media"],
    },
    settings: {
      name: "Palatak",
      color: "#7047eb",
      description: "Stories from our studio",
      types: "Post, Page",
      layout: "Grid",
    },
    activity: posts.map((p) => ({
      name: users.find((u) => u.id === p.author).name,
      action: p.status === "Published" ? "published" : "updated",
      title: p.title,
      time: p.time,
    })),
  };
}
const load = () =>
    JSON.parse(db.prepare("select json from state").get()?.json || "null"),
  save = (s) =>
    db
      .prepare("insert or replace into state values(1,?)")
      .run(JSON.stringify(s));
if (!load()) {
  if (!demo && !(process.env.ADMIN_PASSWORD?.length >= 12)) {
    console.error(
      "First start: copy .env.example to .env, set ADMIN_PASSWORD to at least 12 characters, then run npm start again.",
    );
    process.exit(1);
  }
  save(seed(demo ? id() : process.env.ADMIN_PASSWORD));
}
const sessions = new Map();
app.use(express.static("public"));
app.get("/icons.js", (q, r) =>
  r.sendFile(
    require.resolve("lucide").replace(/dist\/.*$/, "dist/umd/lucide.min.js"),
  ),
);
app.use(
  "/font",
  express.static("node_modules/@fontsource-variable/inter/files"),
);
app.use(express.json({ limit: "3mb" }));
const attempts = new Map();
app.all("/api", (q, r) => {
  r.set("Cache-Control", "no-store");
  const s = load(),
    b = q.body || {},
    token = q.headers.cookie?.match(/(?:^|; )sid=([^;]+)/)?.[1],
    session = sessions.get(token);
  let u = s.users.find(
    (x) => x.active && x.id === session?.id && session.until > Date.now(),
  );
  const fail = (message = "Permission denied") =>
    r.status(400).json({ error: message });
  if (q.method === "POST" && q.headers["x-cms"] !== "1") return fail();
  let op = q.method === "POST" ? b.op : null;
  if (op === "logout") {
    sessions.delete(token);
    return r.json({});
  }
  if (op === "login" || (!u && demo && !op && !token)) {
    u = s.users.find(
      (x) => x.active && (op ? x.email === b.email : x.role === "Admin"),
    );
    if (op && !(demo && b.preview)) {
      let key = q.ip + Math.floor(Date.now() / 60000);
      attempts.set(key, (attempts.get(key) || 0) + 1);
      if (attempts.get(key) > 15) return fail("Try again in a minute");
      if (!u || u.hash !== hash(String(b.password), u.id))
        return fail("Invalid credentials");
    }
    if (u) {
      let key = id();
      sessions.set(key, { id: u.id, until: Date.now() + 28800000 });
      r.cookie("sid", key, {
        httpOnly: true,
        sameSite: "lax",
        secure: q.secure || q.headers["x-forwarded-proto"] === "https",
      });
    }
    op = null;
  }
  if (!u) return r.json({ demo });
  let rights = s.roles[u.role],
    can = (p) => rights.includes(p),
    str = (k) => (typeof b[k] === "string" ? b[k].trim() : ""),
    title = str("title"),
    action = "updated";
  if (op) {
    let p = s.posts.find((x) => x.id === b.id);
    switch (op) {
      case "post":
      case "delete":
        if (
          !can("Write") ||
          (!can("Publish") &&
            p &&
            (p.author !== u.id || p.status === "Published"))
        )
          return fail();
        if (op === "delete") {
          if (!can("Delete") || !p) return fail();
          s.posts = s.posts.filter((x) => x !== p);
          action = "deleted";
          title = p.title;
          break;
        }
        if (
          !title ||
          !str("type") ||
          !["Published", "In review", "Draft"].includes(b.status) ||
          (!can("Publish") && b.status === "Published")
        )
          return fail("Check title, type and status");
        if (!p) {
          p = { author: u.id, id: id() };
          s.posts.push(p);
          action = "created";
        }
        if (b.status === "Published") action = "published";
        Object.assign(p, {
          title,
          type: str("type"),
          status: b.status,
          image: s.media.find((m) => m.url === b.image)?.url || "",
          body: str("body"),
          time: Date.now(),
        });
        break;
      case "media":
        if (
          !can("Media") ||
          !/^data:image\/(png|jpeg|webp|gif);base64,[\w+/=]+$/.test(b.url) ||
          typeof b.url !== "string"
        )
          return fail("Choose a supported image");
        s.media.unshift({ id: id(), name: title, url: b.url });
        action = "uploaded";
        break;
      case "remove":
        if (!can("Delete") || !can("Media")) return fail();
        let m = s.media.find((x) => x.id === b.id);
        if (!m || s.posts.some((x) => x.image === m.url))
          return fail("Image is in use");
        s.media = s.media.filter((x) => x !== m);
        title = m.name;
        action = "removed";
        break;
      case "user":
        if (!can("Users")) return fail();
        let x = s.users.find((x) => x.id === b.id) || { id: id() };
        let email = str("email");
        if (
          u.role !== "Admin" &&
          [x.role, b.role].some(
            (role) =>
              role === "Admin" ||
              (Object.hasOwn(s.roles, role) &&
                s.roles[role].some((p) => !can(p))),
          )
        )
          return fail();
        if (
          !title ||
          !email ||
          !Object.hasOwn(s.roles, b.role) ||
          typeof b.role !== "string" ||
          s.users.some((y) => y !== x && y.email === email) ||
          ((!x.hash || b.password) && str("password").length < 12)
        )
          return fail(
            "Use a unique email and a password of at least 12 characters",
          );
        if (x === u && (!b.active || b.role !== u.role))
          return fail("Cannot disable or change your own role");
        if (str("password")) x.hash = hash(str("password"), x.id);
        Object.assign(x, {
          name: title,
          email,
          active: !!b.active,
          role: b.role,
        });
        if (!s.users.includes(x)) s.users.push(x);
        for (let [k, v] of sessions)
          if (v.id === x.id && k !== token) sessions.delete(k);
        break;
      case "role":
        if (
          u.role !== "Admin" ||
          !/^\w[\w -]{0,40}$/.test(title) ||
          title === "Admin"
        )
          return fail();
        s.roles[title] = permissions.filter((k) => b[k]);
        break;
      case "settings":
        if (
          !can("Design") ||
          !title ||
          !str("types") ||
          !/^#[a-f0-9]{6}$/i.test(str("color"))
        )
          return fail();
        s.settings = {
          name: title,
          color: str("color"),
          types: str("types"),
          layout: str("layout"),
          description: str("description"),
        };
        break;
      default:
        return fail();
    }
    s.activity.unshift({ name: u.name, action, title, time: Date.now() });
    s.activity.length = Math.min(100, s.activity.length);
    save(s);
  }
  r.json({ ...s, demo, me: u.id, users: s.users.map(({ hash, ...x }) => x) });
});
app.get("/published", (q, r) => {
  let s = load();
  r.json({
    settings: s.settings,
    posts: s.posts.filter((x) => x.status === "Published"),
  });
});
module.exports = app;
if (require.main === module) app.listen(3000, "0.0.0.0");
