# @scholarkit/project-files

Small apps, such as Automata, have no projects of their own. Someone who is signed in saves their
work to a project of Cursive, Polemic or Binder, and opens it from there again. This package holds
what those apps share:

- `ProjectFilesServer`: the account and the server's `/api/project-files`.
- `SaveWork`: everything between a click on **Save** and the file in the project. It asks to sign in,
  shows the projects, saves over work that has a place already, and asks first when someone else
  changed that work.
- `OpenWork`: the work of one kind in all projects, to pick from.

The app says what its files are (`Work`). It keeps where each document was saved (`Place`), so the
next save goes to the same file. Import `project-files.css` with the components.

The server side is `apps/api/src/project-files.ts`. It names the files, puts a picture on its page
in Cursive and makes the item in Binder.
