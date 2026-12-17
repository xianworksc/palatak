if (require.main === module && require("node:fs").existsSync(".env"))
  process.loadEnvFile();
const express = require("express");
require("./models/workspace").initialize(
  require.main === module && process.argv[2] === "--reset-admin",
);
const cms = require("./controllers/cms");
const app = express();
app.get("/palatak/xAuth", (req, res) => {
  res.set("X-Robots-Tag", "noindex, nofollow");
  res.sendFile(__dirname + "/admin.html");
});
app.use(express.static(__dirname + "/public"));
app.use(express.static(__dirname + "/dist"));
app.use(
  "/font",
  express.static("node_modules/@fontsource-variable/inter/files"),
);
app.use(express.json({ limit: "3mb" }));
app.get("/published", cms.published);
app.route("/api").get(cms.admin).post(cms.admin);
module.exports = app;
if (require.main === module) app.listen(3000, "0.0.0.0");
