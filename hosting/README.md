# Hosting configuration

Build the uploadable site from the repository root:

```bash
python scripts/build_hosting_package.py
```

The command regenerates the documentation and sitemap, runs production checks,
and creates:

- `dist/algorithms.lolisoft.eu/` — an unpacked document root
- `dist/algorithms.lolisoft.eu-hosting.zip` — a ZIP whose root is ready to upload
- `dist/algorithms.lolisoft.eu-hosting.zip.sha256` — an integrity checksum
- `dist/algorithms.lolisoft.eu-hosting-manifest.json` — build metadata

The generated package includes both `_headers` for compatible static hosts and
`.htaccess` for Apache. If the hosting provider does not support one of these
files, it can be left in place harmlessly or removed after confirming the
provider's security and cache-header configuration.

Upload the **contents** of the unpacked directory, or extract the ZIP directly,
into the document root for `https://algorithms.lolisoft.eu/`. Keep the directory
structure intact and serve the site over HTTPS so the installable web app and
service worker are available.
