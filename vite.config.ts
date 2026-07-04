import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 개발 시 백엔드 주소. 백엔드는 도커(docker compose)로 localhost:8080 에 떠 있다.
const proxyTarget = process.env.VITE_PROXY_TARGET ?? 'http://localhost:8080'

// https://vite.dev/config/
export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      // 브라우저의 /api/* 요청을 백엔드로 전달하면서 /api 프리픽스는 제거
      // 예) /api/health  ->  localhost:8080/health  (같은 출처처럼 보여 CORS 없음)
      '/api': {
        target: proxyTarget,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
  plugins: [react()],
})
