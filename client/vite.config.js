import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The front end calls relative /api paths only. In PA#3 the mock answers on :3001,
// in PA#4 the Express server takes the same port, so nothing here changes.
const apiProxy = {
  '/api': { target: 'http://localhost:3001' },
};

export default defineConfig({
  plugins: [react()],
  server: { proxy: apiProxy },
  preview: { proxy: apiProxy },
});
