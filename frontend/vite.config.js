import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import audioUploadMiddleware from "./middleware/audioUploadMiddleWare.js";
import imageUploadMiddleware from "./middleware/imageUploadMiddleWare.js";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    audioUploadMiddleware(),
    imageUploadMiddleware(),
  ],
})
