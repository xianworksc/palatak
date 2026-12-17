let s,
  u,
  page = "Dashboard",
  filter = "",
  query = "",
  modal = document.querySelector("dialog");
const e = (v) =>
    String(v ?? "").replace(/[&<>"']/g, (k) => "&#" + k.charCodeAt(0) + ";"),
  icon = (n) => `<i data-lucide="${n}"></i>`,
  icons = () => lucide.createIcons(),
  can = (k) => s.roles[u.role].includes(k),
  user = (id) => s.users.find((x) => x.id === id),
  time = (t) => {
    let n = Math.floor((Date.now() - t) / 60000);
    return n < 1
      ? "Just now"
      : n < 60
        ? n + " min ago"
        : n < 1440
          ? Math.floor(n / 60) + "h ago"
          : Math.floor(n / 1440) + "d ago";
  },
  avatar = (n) =>
    `<b class="avatar a${n.charCodeAt(0) % 5}">${e(
      n
        .split(" ")
        .map((x) => x[0])
        .join("")
        .slice(0, 2),
    )}</b>`,
  btn = (text, click, ic = "", cls = "") =>
    `<button class="${cls}" onclick="${click}">${ic ? icon(ic) : ""}${text}</button>`,
  field = (label, name, val = "", type = "text") =>
    `<label>${label}<input type="${type}" name="${name}" value="${e(val)}"></label>`,
  select = (label, name, items, v) =>
    `<label>${label}<select name="${name}">${items.map((k) => `<option ${v === k ? "selected" : ""}>${e(k)}</option>`).join("")}</select></label>`;
async function api(body) {
  try {
    let r = await fetch(
      "/api",
      body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-CMS": "1" },
            body: JSON.stringify(body),
          }
        : {},
    );
    let data = await r.json();
    if (data.error) return alert(data.error);
    s = data;
    modal.close();
    if (!s.me) {
      page = "Dashboard";
      root.innerHTML = `<form class="panel login" onsubmit="submitForm(event,'login')"><h2>Sign in</h2>${field("Email", "email", "", "email") + field("Password", "password", "", "password")}<button class=primary>Sign in</button><button type=button onclick="api()">Refresh session</button></form>`;
      if (body?.op === "logout") api();
      else if (s.demo)
        root.querySelector("form").innerHTML +=
          `<button type=button onclick="api({op:'login',preview:true,email:'admin@example.com'})">Open demo</button>`;
      return;
    }
    u = user(s.me);
    s.posts.sort((a, b) => b.time - a.time);
    render();
  } catch (err) {
    console.error(err);
    alert("Request failed. Check connection or upload size.");
  }
}
function submitForm(ev, op, id) {
  ev.preventDefault();
  api({ ...Object.fromEntries(new FormData(ev.target)), op, id });
}
function go(p, f = "") {
  page = p;
  filter = f;
  query = "";
  modal.close();
  render();
}
function render() {
  document.documentElement.style.setProperty("--accent", s.settings.color);
  let nav = {
    Dashboard: "layout-dashboard",
    Content: "files",
    Media: "images",
    Activity: "history",
    ...(can("Users") ? { Users: "users" } : {}),
    ...(u.role === "Admin" ? { Roles: "shield-check" } : {}),
    ...(can("Design") ? { Settings: "settings" } : {}),
  };
  if (!nav[page]) page = "Dashboard";
  let dash = page === "Dashboard";
  root.innerHTML = `<aside><button class="mobile" onclick="this.parentElement.classList.remove('open')">Close menu</button><strong><em>${icon("layers")}</em>${e(s.settings.name)}</strong><small>WORKSPACE</small>${Object.entries(
    nav,
  )
    .map(
      ([n, i]) =>
        (["Users", "Roles", "Settings"].filter((x) => nav[x])[0] === n
          ? "<small>MANAGEMENT</small>"
          : "") + btn(n, `go('${n}')`, i, n === page ? "active" : ""),
    )
    .join(
      "",
    )}<footer>${avatar(u.name)}<div>${e(u.name)}<sub>${e(u.role)}</sub></div>${btn("", `api({op:'logout'})`, "log-out")}</footer></aside><main><header>${btn("", 'document.querySelector("aside")'.replaceAll('"', "'") + ".classList.toggle('open')", "menu", "mobile")}<span>${icon("house")} / &nbsp; ${page}</span><div class=push></div>${btn("View site", "window.open('/?site')", "external-link", "outline")}${btn("", "go('Activity')", "bell")}${avatar(u.name)}</header><section><div class=row><div><h1>${page}</h1>${dash ? `<p>Welcome back, ${e(u.name.split(" ")[0])}! Here's what's happening today.</p>` : ""}</div><div class=push></div>${(dash || page === "Content") && can("Write") ? btn("New content", "edit()", "plus", "primary") : ""}</div><div id=body></div></section></main>`;
  let out = document.querySelector("#body");
  if (dash)
    out.innerHTML =
      stats() +
      `<div class=columns><article class=panel>${head("Recent content", "Content")}${table(s.posts.slice(0, 5))}</article><article class=panel>${head("Recent activity", "Activity")}${activity(5)}</article></div>`;
  if (page === "Content") {
    out.innerHTML = `<div class="row tools"><input placeholder="Search content…" oninput="query=this.value;list()">${select("", "status", ["All statuses", "Published", "Draft", "In review"], filter)}</div><article class=panel id=listBox></article>`;
    out.querySelector("select").onchange = (ev) => {
      filter = ev.target.value;
      list();
    };
    list();
  }
  if (page === "Activity")
    out.innerHTML = `<article class=panel>${activity(100)}</article>`;
  if (page === "Media")
    out.innerHTML =
      (can("Media")
        ? '<label>Upload image (max 2 MB)<input type=file accept="image/jpeg,image/png,image/webp,image/gif" onchange="upload(this.files[0])"></label>'
        : "") +
      `<div class=grid>${s.media.map((m) => `<article class=panel><img src="${e(m.url)}"><div class=row>${e(m.name)}${can("Delete") && can("Media") ? btn("", `removeItem('remove','${m.id}')`, "trash-2") : ""}</div></article>`).join("")}</div>`;
  if (page === "Users" || page === "Roles") {
    let users = page === "Users";
    out.innerHTML =
      btn(
        users ? "Add user" : "Add role",
        users ? "account()" : "role()",
        "plus",
        "primary",
      ) +
      `<article class=panel>${(users ? s.users : Object.keys(s.roles)).map((x, i) => `<div class="row item">${users ? avatar(x.name) + e(x.name) + " · " + e(x.email) + " · " + e(x.role) + (x.active ? "" : " (inactive)") : e(x) + " — " + e(s.roles[x].join(", "))}<div class=push></div>${x === "Admin" ? "" : btn("", users ? `account(${i})` : `role(${i})`, "pencil")}</div>`).join("")}</article>`;
  }
  if (page === "Settings") {
    let x = s.settings;
    out.innerHTML = `<form class="panel pad" onsubmit="submitForm(event,'settings')">${field("Site name", "title", x.name) + field("Description", "description", x.description) + field("Accent", "color", x.color, "color") + field("Content types (comma separated)", "types", x.types) + select("Site layout", "layout", ["Grid", "List"], x.layout)}<button class=primary>Save settings</button></form>`;
  }
  icons();
}
function stats() {
  return `<div class=stats>${[
    ["Total content", "files", s.posts, "#744be8"],
    [
      "Published",
      "circle-check",
      s.posts.filter((p) => p.status === "Published"),
      "#0ba77a",
    ],
    [
      "Drafts",
      "file-pen-line",
      s.posts.filter((p) => p.status === "Draft"),
      "#ed9417",
    ],
    ["Media files", "image", s.media, "#3983ef"],
  ]
    .map(
      ([label, i, a, c], j) =>
        `<button class=panel style="--c:${c}" onclick="go('${j === 3 ? "Media" : "Content"}','${["", "Published", "Draft", ""][j]}')"><em>${icon(i)}</em>${label}<strong>${a.length}</strong><svg class=spark viewBox="0 0 100 36" aria-hidden=true><defs><linearGradient id="g${j}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".22"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><path d="M0 27 ${["Q10 27 16 20 T32 22 T49 15 T65 16 T82 10 L100 3", "Q9 30 20 16 T40 19 T60 13 T78 12 L100 2", "L12 21 Q20 14 30 22 T48 19 T68 20 T86 15 L100 10", "Q10 29 21 20 T38 21 T55 14 T74 13 L100 4"][j]} V36 H0" fill="url(#g${j})" stroke="${c}" stroke-width="2" stroke-dasharray="118 200"/></svg></button>`,
    )
    .join("")}</div>`;
}
function head(t, p) {
  return `<div class=row><h2>${t}</h2><div class=push></div>${btn("View all", `go('${p}')`, "arrow-right", "link")}</div>`;
}
function list() {
  listBox.innerHTML = table(
    s.posts.filter(
      (p) =>
        (!filter || filter === "All statuses" || filter === p.status) &&
        p.title.toLowerCase().includes(query.toLowerCase()),
    ),
  );
  icons();
}
function table(a) {
  return `<div class=scroll><table><thead><tr><th>Title<th>Status<th>Author<th>Updated<th></thead><tbody>${a.map((p) => `<tr onclick="edit('${p.id}')"><td><div class=row>${p.image ? `<img src="${e(p.image)}">` : icon("file-text")}<div>${e(p.title)}<sub>${e(p.type)}</sub></div></div><td><mark class="${p.status.split(" ")[0]}">● &nbsp;${p.status}</mark><td title="${e(user(p.author).name)}">${avatar(user(p.author).name)}<td>${time(p.time)}<td>${icon("ellipsis")}</tr>`).join("")}</tbody></table>${a.length ? "" : "<p class=pad>No content yet.</p>"}</div>`;
}
function activity(n) {
  return (
    s.activity
      .slice(0, n)
      .map(
        (x) =>
          `<div class=event>${avatar(x.name)}<div><b>${e(x.name)}</b> ${x.action}<br>${e(x.title)}<sub>${time(x.time)}</sub></div></div>`,
      )
      .join("") || "<p class=pad>No activity yet.</p>"
  );
}
function form(op, title, fields, id = "", readonly = false) {
  modal.innerHTML = `<form onsubmit="submitForm(event,'${op}','${id}')"><h2>${title}</h2><fieldset ${readonly ? "disabled" : ""}>${fields}</fieldset><div class=row>${op === "post" && id && can("Delete") && !readonly ? `<button type=button onclick="removeItem('delete','${id}')">Delete</button>` : ""}<div class=push></div><button type=button onclick="modal.close()">Close</button>${readonly ? "" : "<button class=primary>Save</button>"}</div></form>`;
  modal.showModal();
}
function edit(id) {
  let p = s.posts.find((x) => x.id === id) || {},
    ro =
      !can("Write") ||
      (!!id &&
        !can("Publish") &&
        (p.author !== u.id || p.status === "Published"));
  form(
    "post",
    ro ? "View content" : id ? "Edit content" : "New content",
    field("Title", "title", p.title) +
      select(
        "Type",
        "type",
        [
          ...new Set(
            [
              ...s.settings.types.split(",").map((x) => x.trim()),
              p.type,
            ].filter(Boolean),
          ),
        ],
        p.type,
      ) +
      select(
        "Status",
        "status",
        can("Publish") || ro
          ? ["Draft", "In review", "Published"]
          : ["Draft", "In review"],
        p.status,
      ) +
      `<label>Cover image<select name=image><option value="">None</option>${s.media.map((m) => `<option value="${e(m.url)}" ${p.image === m.url ? "selected" : ""}>${e(m.name)}</option>`).join("")}</select></label><label>Body<textarea name=body rows=8>${e(p.body)}</textarea></label>`,
    id,
    ro,
  );
}
function account(i) {
  let x = s.users[i] || {};
  form(
    "user",
    x.id ? "Edit user" : "Add user",
    field("Name", "title", x.name) +
      field("Email", "email", x.email, "email") +
      field(
        "Password (12+ characters)" + (x.id ? " — leave blank to keep" : ""),
        "password",
        "",
        "password",
      ) +
      select("Role", "role", Object.keys(s.roles), x.role || "Author") +
      `<label><input type=checkbox name=active ${x.active !== false ? "checked" : ""}> Active</label>`,
    x.id,
  );
}
function role(i) {
  let k = Object.keys(s.roles)[i];
  form(
    "role",
    "Role permissions",
    field("Name", "title", k).replace(
      "<input",
      k ? "<input readonly" : "<input",
    ) +
      s.roles.Admin.map(
        (p) =>
          `<label><input type=checkbox name=${p} ${s.roles[k]?.includes(p) ? "checked" : ""}> ${p}</label>`,
      ).join("") +
      "<p>User managers can only manage roles within their permissions.</p>",
  );
}
function upload(f) {
  if (!f) return;
  if (f.size > 2000000) return alert("Maximum 2 MB");
  let reader = new FileReader();
  reader.onload = () => api({ op: "media", title: f.name, url: reader.result });
  reader.readAsDataURL(f);
}
function removeItem(op, id) {
  if (confirm("Permanently delete this item?")) api({ op, id });
}
async function site() {
  let { settings: x, posts } = await (await fetch("/published")).json();
  let id = location.hash.slice(1);
  document.documentElement.style.setProperty("--accent", x.color);
  root.innerHTML = `<section class=site><a href="/?site"><h1>${e(x.name)}</h1></a><p>${e(x.description)}</p><div class="${x.layout === "Grid" && !id ? "grid" : ""}">${posts
    .sort((a, b) => b.time - a.time)
    .filter((p) => !id || p.id === id)
    .map(
      (p) =>
        `<article class=panel>${p.image ? `<img src="${e(p.image)}">` : ""}<div class=pad><sub>${e(p.type)}</sub><a href="#${p.id}"><h2>${e(p.title)}</h2></a><div style="white-space:pre-wrap">${e(id ? p.body : p.body.slice(0, 110))}</div></div></article>`,
    )
    .join("")}</div></section>`;
}
if (location.search === "?site") {
  onhashchange = site;
  site();
} else api();
