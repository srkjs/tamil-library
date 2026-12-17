# Noolagam · நூலகம்

A responsive Tamil PDF library, inspired by the personal, tactile shelves of Shelf Portrait and Netflix-style author collections.

## Run locally

Use **Node.js 24** (`nvm use`), then:

```sh
npm ci
npm run dev
```

```sh
npm run build
npm run preview
npm run lint
```

GitHub Pages builds use Node 24. Vite uses a relative base, so the app works under a repository subpath.

## Library and reader

- 422 catalogued books, seven author shelves, title/author search and author filters.
- Saved-book shelf, recently read shelf and automatic page-progress restoration.
- PDF page navigation, keyboard shortcuts, fit-to-width, zoom, rotation, fullscreen, download, paper/sepia/night themes.
- Page bookmarks with notes and deletion, and text search (scanned PDFs need an OCR text layer for search).
- Explicit **Save offline** stores PDF bytes in IndexedDB. The production service worker caches the app, catalog, PDF worker, decoders and fonts; viewed covers are cached as they load.
- Reading data is local to this browser/device, with no account or cross-device sync. Browser storage clearing/eviction removes it.

The default source is [srkjs/tamil-books](https://github.com/srkjs/tamil-books). PDFs use GitHub's **media** endpoint because the repository stores books with Git LFS; raw URLs return pointer files. Source settings change the PDF location, not the catalog. To change the collection, regenerate or edit `public/catalog.json` and its cover assets. Local source mode expects the same author folder hierarchy under `public/tamil-books/`.

The production service worker requires HTTPS (or localhost) and a successful first online visit. Use **Save offline** for each book before disconnecting. New builds activate after existing tabs using the previous version close; reload after reopening to receive an update.

PDF.js decoder/font assets are copied from the installed package by Vite; generated `public/pdf-assets/` is ignored by Git. Reader code is loaded only when opening a book.

## Keyboard

- Left/Right or Page Up/Page Down: change page outside text fields.
- Escape: leave the reader (the browser handles Escape from fullscreen first).
- Tab / Shift+Tab: navigate reader controls.

## Design attribution

Craft guidance informed by [unslop by Damir Sokolovsky](https://github.com/sokolovsky/unslop), CC BY 4.0. Shelf Portrait is a visual reference, not an affiliation.
