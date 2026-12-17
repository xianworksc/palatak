const crypto = require("node:crypto"),
  fs = require("fs"),
  { DatabaseSync } = require("node:sqlite");
fs.mkdirSync("data", { recursive: true });
const demo = process.env.DEMO === "1",
  db = new DatabaseSync(`data/${demo ? "demo" : "cms"}.db`);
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
function initialize(reset) {
  if (reset) {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (demo || !ADMIN_EMAIL || !(ADMIN_PASSWORD?.trim().length >= 12)) {
      console.error(
        "Disable demo mode and set ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters).",
      );
      process.exit(1);
    }
    db.exec("BEGIN IMMEDIATE");
    const state = load();
    const admin = state?.users.find(
      (x) => x.active && x.role === "Admin" && x.email === ADMIN_EMAIL,
    );
    if (!admin) {
      db.exec("ROLLBACK");
      console.error(
        "No active administrator matches ADMIN_EMAIL. For a new database run npm start first.",
      );
      process.exit(1);
    }
    admin.hash = hash(ADMIN_PASSWORD, admin.id);
    save(state);
    db.exec("COMMIT");
    db.close();
    console.log("Administrator password updated. Run npm start.");
    process.exit(0);
  }
  if (!load()) {
    if (!demo && !(process.env.ADMIN_PASSWORD?.length >= 12)) {
      console.error(
        "First start: copy .env.example to .env, set ADMIN_PASSWORD to at least 12 characters, then run npm start again.",
      );
      process.exit(1);
    }
    save(seed(demo ? id() : process.env.ADMIN_PASSWORD));
  }
}
module.exports = { initialize, load, save, id, hash, permissions, demo };
