# @scholarkit/small-app

What the small browser apps share. These apps have no server: a document stays in the browser, and a link holds a copy of the whole document.

- `createShelf` keeps an app's documents in local storage, with undo, redo and links
- `download`, `pickFile`, `toPng` and `fileName` for files
- `historyKey`, `MOD` and `SHIFT_MOD` for keyboard shortcuts
- `toast` and `Toaster` for a short note at the bottom of the window
- `IconButton`
- `PreviewCard`: a card with a picture beside the button you point at, such as an example. Its look is in `preview-card.css`, which `frame.css` includes
- `frame.css`: buttons, fields, the header, the page to start something new and the export dialog, on the editor package's tokens

It holds no text, so it has no catalogs: an app passes its own labels. Logic uses all of it, Automata the preview card.
