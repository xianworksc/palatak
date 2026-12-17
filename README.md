# Palatak CMS

## First start on Windows (PowerShell)

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Set your email and enter a unique password of at least 12 characters between the quotes. Save the file, then run `npm start` and open http://localhost:3000. The file is ignored by Git. Existing environment variables take precedence. Changing the file does not reset an existing account.

Use Node 22.22+ and `npm ci`. Run `npm test` for the publishing and permissions integration test.

For a private installation, leave DEMO unset, set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) via your environment or secret manager and run `npm start`. These variables initialize the first account only. Open port 3000 for administration and `/?site` for public content. Use HTTPS in deployment. Back up `data/cms.db` with SQLite backup tools. Sessions are in memory and expire after eight hours or a restart.

`DEMO=1 npm start` uses a separate sample database and grants visitors admin access. Never enter sensitive information in demo mode.

Settings controls the name, description, accent, content types and public layout. Upload covers in Media before selecting them in Content. All active accounts can read internal content, activity and the user directory. Write allows editing one's own unpublished entries. Publish combined with Write allows editing all entries and publishing. Delete additionally allows removal of editable entries or unused media with Media permission. Users allows account management within the manager's permission set. Design allows settings changes. Only Admin manages roles. Disable accounts to revoke access.

Designed for small sites: the SQLite record contains the whole workspace including inline images (2 MB each). For large libraries use separate object storage and paginated records. The editor stores plain text, not HTML.
