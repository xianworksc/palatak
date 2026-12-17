const crypto = require("node:crypto");
const demo = process.env.DEMO === "1";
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
  let media = ["terraces", "coast", "market", "palms"]
    .slice(0, demo ? 6 : 0)
    .map((name, i) => ({ id: id(), name, url: `/${name}.jpg` }));
  let posts = media.map((m, i) => ({
    id: id(),
    title: [
      "The living terraces of Batad",
      "Island hopping in El Nido",
      "A taste of Guimaras",
      "The palm roads of Siargao",
      "Finding the perfect light",
      "Beyond the summit",
    ][i],
    type: ["Nature", "Travel", "Food", "Travel"][i],
    status: "Published",
    author: users[[1, 0, 2, 3, 1, 0][i]].id,
    image: m.url,
    body: [
      `In the mountains of Ifugao, an amphitheater of rice fields wraps around a small village. The terraces change color with the seasons, from mirrored water to brilliant green.

Walk the stone paths with a local guide and listen for water slipping between the walls. These are working farms, tended by families who have shaped this landscape for generations.`,
      `From the shore of El Nido, the limestone cliffs look almost blue. Up close, a narrow passage between the rocks opens into a clear lagoon.

Choose a small boat, bring a refillable bottle and give the reef plenty of space.`,
      `There is a particular fragrance to a basket of ripe Guimaras mangoes. At the market, follow the sweet scent to stalls stacked high with golden fruit.

Try one chilled and sliced, then look for the island’s take on mango pizza.`,
      `Beyond the surf breaks, the road turns inland through a sea of coconut palms. Late afternoon shadows stretch across the bends.

Take the slow route between villages and stop for fresh coconut water along the way.`,
    ][i],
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
      color: "#116352",
      description: "Stories from the Philippine islands",
      types: "Nature, Travel, Food, Culture, Page",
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
// A revision guards read-modify-write operations across overlapping requests.
let pool, memory;
async function load() {
  if (memory) return structuredClone(memory);
  const [[row]] = await pool.execute(
    "SELECT payload, revision FROM palatak_workspace WHERE id=1",
  );
  return row && { state: JSON.parse(row.payload), revision: row.revision };
}
async function save(state, revision) {
  if (memory) {
    if (memory.revision === revision) {
      memory = { state: structuredClone(state), revision: revision + 1 };
      return;
    }
  } else {
    const [result] = await pool.execute(
      "UPDATE palatak_workspace SET payload=?, revision=revision+1 WHERE id=1 AND revision=?",
      [JSON.stringify(state), revision],
    );
    if (result.affectedRows) return;
  }
  throw Object.assign(new Error("Workspace changed"), { code: "CONFLICT" });
}
async function initialize(mode) {
  const {
    DB_HOST,
    DB_PORT,
    DB_USER,
    DB_PASSWORD,
    DB_NAME,
    ADMIN_EMAIL,
    ADMIN_PASSWORD,
  } = process.env;
  const reset = mode === "--reset-admin",
    migrate = mode === "--migrate";
  if (demo || mode === "test") {
    if (reset || migrate) throw Error("Disable demo mode first.");
    memory = { state: seed(demo ? id() : ADMIN_PASSWORD), revision: 0 };
    return;
  }
  if (!DB_USER) throw Error("Configure MySQL in .env using .env.example.");
  pool = require("mysql2/promise").createPool({
    host: DB_HOST || "127.0.0.1",
    port: Number(DB_PORT || 3306),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME || "palatak",
    charset: "utf8mb4",
    connectionLimit: 5,
  });
  await pool.query(
    "CREATE TABLE IF NOT EXISTS palatak_workspace (id TINYINT PRIMARY KEY, revision INT UNSIGNED NOT NULL DEFAULT 0, payload LONGTEXT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
  );
  const current = await load();
  if (migrate && current)
    throw Error("Migration requires an empty target workspace.");
  if (current && !reset) return;
  if (!migrate && !(ADMIN_PASSWORD?.trim().length >= 12))
    throw Error("Set ADMIN_PASSWORD (12+ characters).");
  if (reset) {
    const admin = current?.state.users.find(
      (x) => x.active && x.role === "Admin" && x.email === ADMIN_EMAIL,
    );
    if (!admin) throw Error("No matching active administrator.");
    admin.hash = hash(ADMIN_PASSWORD, admin.id);
    return save(current.state, current.revision);
  }
  let state;
  if (migrate) {
    const legacy = new (require("node:sqlite").DatabaseSync)("data/cms.db", {
      readOnly: true,
    });
    try {
      state = JSON.parse(
        legacy.prepare("SELECT json FROM state WHERE id=1").get().json,
      );
    } finally {
      legacy.close();
    }
  } else {
    if (require("fs").existsSync("data/cms.db"))
      throw Error(
        "Existing SQLite database found. Run npm run migrate before starting.",
      );
    state = seed(ADMIN_PASSWORD);
  }
  await pool.execute(
    "INSERT INTO palatak_workspace (id,payload) VALUES (1,?)",
    [JSON.stringify(state)],
  );
}
module.exports = {
  initialize,
  load,
  save,
  id,
  hash,
  permissions,
  demo,
  close: () => pool?.end(),
};
