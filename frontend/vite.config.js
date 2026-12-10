import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { vocabularyDictionaryProxy } from './vocabularyDictionaryProxy.js'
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
  // k khai bao proxy : fe -> localhost:5173/api
  // khai bao proxy: fe -> localhost:5173/api -> proxy -> dict.minhqnd.com
  server: { proxy: vocabularyDictionaryProxy() },
  preview: { proxy: vocabularyDictionaryProxy() },
})
