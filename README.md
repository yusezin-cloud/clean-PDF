# Clean PDF

A small, static, client-side web app that strips hidden metadata and
embedded scripts from PDF files. All processing happens in the browser
tab using [pdf-lib](https://pdf-lib.js.org/) — files are never uploaded
anywhere.

## What it removes

- Document info dictionary fields: Title, Author, Subject, Keywords,
  Producer, Creator, CreationDate, ModDate
- The XMP metadata stream
- Document-level auto-run actions (`/OpenAction`, `/AA`)
- Embedded JavaScript referenced from the document's name tree

## Running locally

No build step or dependencies are required. Serve the directory with any
static file server, for example:

```sh
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Files

- `index.html` / `style.css` — page markup and styling
- `app.js` — drag-and-drop handling and the cleaning logic
- `vendor/pdf-lib.min.js` — vendored copy of pdf-lib 1.17.1 (UMD build),
  so the app has no external runtime dependencies
