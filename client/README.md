# client/

React + Vite front end (PA#3). Created in sprint 1 with:

```bash
cd client
npm create vite@latest . -- --template react   # choose "Ignore files and continue" (keeps this README)
rm eslint.config.js                             # the root eslint.config.js already lints client/
```

Planned layout:

```
src/
  api/          fetch wrapper (token, error shape) + one module per resource
  auth/         AuthContext, RequireRole
  components/   AsyncView (loading / error + Thử lại / empty), layout, shared UI
  pages/        one folder per role: public/, customer/, admin/, staff/, superadmin/
  styles/       tokens.css (colours, type, --space-*), base.css
```

`client/dist/` is handed in with PA#3: rebuild after the last change.
