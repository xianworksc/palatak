# Palatak

A Philippine travel journal and CMS. React renders the public site at `/` and the separate administration area at `/palatak/xAuth`. Express routes live in `server.js`, controller logic in `controllers/cms.js`, MySQL storage in `models/workspace.js` and React components in `views/`.

## Windows setup

Use Node 22.22+ and MySQL 8. Start MySQL and run the following in a MySQL client as a database administrator. Replace the example password with a unique secret.

```sql
CREATE DATABASE palatak CHARACTER SET utf8mb4;
CREATE USER 'palatak'@'localhost' IDENTIFIED BY 'replace-with-a-private-password';
GRANT CREATE, SELECT, INSERT, UPDATE ON palatak.* TO 'palatak'@'localhost';
```

In PowerShell at the repository root:

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Copy missing `DB_*` keys from `.env.example` into any existing `.env`. Set DB_PASSWORD to the MySQL user's password. ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters) are separate CMS credentials for a fresh installation. Shell variables override `.env`. Do not commit secrets.

### Upgrading from SQLite

Stop the old server. Back up `data/cms.db` and run `npm run migrate` **before starting the new version**. This reads the old workspace without modifying it, including user hashes, settings, posts and media. It refuses to overwrite an existing MySQL workspace. Existing credentials and custom colors remain unchanged. Skip migration for a new installation.

### Run

- `npm run dev` builds once then uses concurrently to run Node watch and esbuild watch together. Refresh the browser after frontend edits. Both are served on http://localhost:3000.
- `npm start` builds and serves without watchers. Use HTTPS in deployment. Sessions are in memory, expiring after eight hours or restart.
- `npm run reset-admin` with the server stopped replaces only the matching active administrator's password using ADMIN_EMAIL and ADMIN_PASSWORD. Changing `.env` alone does not reset passwords.
- `npm test` builds and runs isolated in-memory API tests. To exercise real MySQL, set `PALATAK_TEST_DB` to an **empty disposable database** ending in `_test` and export the DB connection variables in the shell before running tests. The test leaves data in that database.
- For a disposable preview only, set `DEMO=1` before starting. This bypasses login, uses sample stories and keeps changes in memory only. Never enable it on a private installation.

## Publishing

Upload cover images in Media, then create content and set its status to Published. The newest published entry starts the featured carousel. Readers can search, filter by type and save stories in their browser. Configure name, About description, accent, content types and layout in Settings. Demo illustrations and photography are AI generated.

All active accounts can read internal content, activity and the user directory. Write allows editing one's own unpublished entries. Publish with Write allows editing all entries and publishing. Delete additionally allows removal of editable entries or unused images with Media permission. Users allows account management within the manager's permissions. Design allows settings changes. Only Admin manages roles. Disable accounts to revoke access.

For small sites: MySQL stores the workspace as one versioned JSON document in `palatak_workspace`. Conflicting writes return HTTP 409. Back up the database regularly. Images (2 MB each) are inline, so the total document must fit MySQL's `max_allowed_packet`. For larger sites move media to object storage.
