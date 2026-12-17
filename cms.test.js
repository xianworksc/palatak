const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  crypto = require("node:crypto");
test("publishing and role enforcement", async (t) => {
  const dir = fs.mkdtempSync(os.tmpdir() + "/cms-"),
    cwd = process.cwd();
  process.chdir(dir);
  delete process.env.DEMO;
  process.env.ADMIN_PASSWORD = crypto.randomUUID();
  await require("./models/workspace").initialize("test");
  const server = require("./server").listen(0);
  t.after(() => {
    server.close();
    process.chdir(cwd);
    fs.rmSync(dir, { recursive: true });
  });
  const base = `http://localhost:${server.address().port}`;
  const home = await (await fetch(base + "/")).text();
  assert.match(home, /site\.js/);
  assert.doesNotMatch(home, /app\.js|xAuth/);
  const login = await fetch(base + "/palatak/xAuth");
  assert.match(login.headers.get("x-robots-tag"), /noindex/);
  assert.match(await login.text(), /app\.js/);
  async function post(body, cookie = "", status = 200) {
    let r = await fetch(base + "/api", {
      method: "POST",
      headers: { cookie, "x-cms": "1", "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(r.status, status);
    return {
      cookie: r.headers.get("set-cookie")?.split(";")[0],
      data: await r.json(),
    };
  }
  const password = process.env.ADMIN_PASSWORD,
    email = "author@example.org";
  let admin = (
    await post({
      op: "login",
      email: process.env.ADMIN_EMAIL || "admin@example.com",
      password,
    })
  ).cookie;
  await post(
    {
      op: "user",
      role: "Author",
      title: "Author",
      email,
      password,
      active: true,
    },
    admin,
  );
  let author = (await post({ op: "login", email, password })).cookie;
  let p = { op: "post", type: "Post", title: "Example", status: "Published" };
  await post(p, author, 400);
  await post({ op: "role", title: "Author", Users: true }, author, 400);
  let draft = await post({ ...p, status: "Draft" }, author);
  let published = async () =>
    (await (await fetch(base + "/published")).json()).posts;
  assert.equal((await published()).length, 0);
  await post({ ...p, id: draft.data.posts[0].id }, admin);
  assert.equal((await published()).length, 1);
});
