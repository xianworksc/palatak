const test = require("node:test");
const assert = require("node:assert/strict");
const database = process.env.PALATAK_TEST_DB;
test(
  "MySQL migration, revision conflicts and password reset",
  { skip: !database },
  async (t) => {
    assert.match(database, /^\w+_test$/);
    const fs = require("node:fs"),
      crypto = require("node:crypto"),
      cwd = process.cwd(),
      dir = fs.mkdtempSync(require("node:os").tmpdir() + "/palatak-");
    process.chdir(dir);
    delete process.env.DEMO;
    process.env.DB_NAME = database;
    process.env.ADMIN_EMAIL = "migration@example.org";
    process.env.ADMIN_PASSWORD = crypto.randomUUID();
    const store = require("./models/workspace");
    t.after(async () => {
      await store.close();
      process.chdir(cwd);
      fs.rmSync(dir, { recursive: true });
    });
    fs.mkdirSync("data");
    const db = new (require("node:sqlite").DatabaseSync)("data/cms.db");
    db.exec("CREATE TABLE state(id INTEGER PRIMARY KEY,json TEXT)");
    const admin = {
      id: crypto.randomUUID(),
      email: process.env.ADMIN_EMAIL,
      active: true,
      role: "Admin",
    };
    db.prepare("INSERT INTO state VALUES(1,?)").run(
      JSON.stringify({ users: [admin], posts: [] }),
    );
    db.close();
    await store.initialize("--migrate");
    const { state, revision } = await store.load();
    assert.deepEqual(state.users, [admin]);
    await store.save(state, revision);
    await assert.rejects(store.save(state, revision), { code: "CONFLICT" });
    await store.close();
    await store.initialize("--reset-admin");
    assert.equal(
      (await store.load()).state.users[0].hash,
      store.hash(process.env.ADMIN_PASSWORD, admin.id),
    );
  },
);
