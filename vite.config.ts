import { defineConfig } from 'vite';

export default defineConfig({
  // Względne ścieżki, żeby build dało się otworzyć z dysku i włożyć w okienko .exe.
  base: './',
  server: {
    port: 5173,
    strictPort: true,
  },
});
