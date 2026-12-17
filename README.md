# Palatak CMS

## First start on Windows (PowerShell)

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Set your email and enter a unique password of at least 12 characters between the quotes. Save the file, then run `npm start` and sign in at http://localhost:3000/palatak/xAuth. The file is ignored by Git. Existing environment variables take precedence. Changing the file does not reset an existing account.

Use Node 22.22+ and `npm ci`. Run `npm test` for the publishing and permissions integration test.

For a private installation, leave DEMO unset, set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) via your environment or secret manager and run `npm start`. These variables initialize the first account only. The public website is at `/`. Bookmark `/palatak/xAuth` for administration; the public website does not link to it. Use HTTPS in deployment. Back up `data/cms.db` with SQLite backup tools. Sessions are in memory and expire after eight hours or a restart.

`DEMO=1 npm start` uses a separate sample database and grants visitors admin access. Never enter sensitive information in demo mode.

Settings controls the name, description, accent, content types and public layout. Upload covers in Media before selecting them in Content. All active accounts can read internal content, activity and the user directory. Write allows editing one's own unpublished entries. Publish combined with Write allows editing all entries and publishing. Delete additionally allows removal of editable entries or unused media with Media permission. Users allows account management within the manager's permission set. Design allows settings changes. Only Admin manages roles. Disable accounts to revoke access.

Designed for small sites: the SQLite record contains the whole workspace including inline images (2 MB each). For large libraries use separate object storage and paginated records. The editor stores plain text, not HTML.

### Reset an existing administrator password

Stop the server first. Set `ADMIN_EMAIL` to the existing active administrator's exact email and `ADMIN_PASSWORD` to a new unique password (12+ characters) in `.env`. Shell variables override `.env`; clear any old overrides. Run `npm run reset-admin`, then `npm start`. This local command replaces only that account's password hash in the private database. It does not run in demo mode.

## React and Node.js MVC

`server.js` wires Express routes to `controllers/cms.js`, which handles authentication, permissions and requests. `models/workspace.js` manages the SQLite workspace, initialization and password reset. The React views in `views/site.jsx` (public) and `views/app.jsx` with `views/forms.jsx` (admin) use separate bundles. Run `npm ci` after updating dependencies. `npm start` and `npm test` build both bundles automatically; run `npm run build` and refresh after editing JSX while the server is running. Do not commit generated `dist/` files.
