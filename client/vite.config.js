import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The front end calls relative /api paths only. In PA#3 the mock answers on :3001,
// in PA#4 the Express server takes the same port, so nothing here changes.
// /catalogue/ serves the catalogue photos (mock/public/catalogue), whose root-relative
// URLs come in the catalogue answers of docs/api/catalogue.md.
const apiProxy = {
  '/api': { target: 'http://localhost:3001' },
  '/catalogue/': { target: 'http://localhost:3001' },
};

export default defineConfig({
  plugins: [react()],
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
});
