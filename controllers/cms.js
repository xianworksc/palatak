const {
  load,
  save,
  id,
  hash,
  permissions,
  demo,
} = require("../models/workspace");
const sessions = new Map();
const attempts = new Map();
exports.admin = async (q, r) => {
  r.set("Cache-Control", "no-store");
  const { state: s, revision } = await load(),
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
    await save(s, revision);
  }
  r.json({ ...s, demo, me: u.id, users: s.users.map(({ hash, ...x }) => x) });
};
exports.published = async (q, r) => {
  const { state: s } = await load();
  r.json({
    settings: s.settings,
    posts: s.posts.filter((x) => x.status === "Published"),
  });
};
