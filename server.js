if (require.main === module && require("node:fs").existsSync(".env"))
  process.loadEnvFile();
const express = require("express");
const workspace = require("./models/workspace");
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
app.use((err, req, res, next) => {
  console.error(err.code || err.name);
  res
    .status(err.code === "CONFLICT" ? 409 : 500)
    .json({
      error:
        err.code === "CONFLICT"
          ? "Workspace changed. Refresh and retry."
          : "Request failed. Check server logs.",
    });
});
module.exports = app;
if (require.main === module) {
  const mode = ["--migrate", "--reset-admin"].includes(process.argv[2])
    ? process.argv[2]
    : undefined;
  workspace
    .initialize(mode)
    .then(async () => {
      if (mode === "--reset-admin" || mode === "--migrate") {
        await workspace.close();
        console.log("Workspace updated.");
        return;
      }
      app.listen(3000, "0.0.0.0", () =>
        console.log("Palatak listening on port 3000"),
      );
    })
    .catch(async (err) => {
      console.error(err.code || err.message);
      await workspace.close();
      process.exitCode = 1;
    });
}
