import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Keep the catalogue's source files shared with the mock. The PA#3 static host
// only forwards /api, so the build must serve the same image URLs from dist.
const catalogueDirectory = new URL('../mock/public/catalogue/', import.meta.url);

function catalogueAssets() {
  return {
    name: 'gradstudio-catalogue-assets',
    apply: 'build',
    generateBundle() {
      for (const entry of readdirSync(catalogueDirectory, { withFileTypes: true })) {
        if (entry.isFile() && /^[a-z0-9-]+\.jpg$/.test(entry.name)) {
          this.emitFile({
            type: 'asset',
            fileName: `catalogue/${entry.name}`,
            source: readFileSync(new URL(entry.name, catalogueDirectory)),
          });
        }
      }
    },
  };
}

const apiProxy = { '/api': { target: 'http://localhost:3001' } };

export default defineConfig({
  plugins: [react(), catalogueAssets()],
  server: {
    proxy: {
      ...apiProxy,
      '/catalogue/': { target: 'http://localhost:3001' },
    },
  },
  preview: { proxy: apiProxy },
});
