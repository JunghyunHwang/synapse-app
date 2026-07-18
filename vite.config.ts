import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 개발 시 백엔드 주소. 백엔드는 도커(docker compose)로 localhost:8080 에 떠 있다.
const proxyTarget = process.env.VITE_PROXY_TARGET ?? 'http://localhost:8080'

// https://vite.dev/config/
export default defineConfig({
  server: {
    port: 5173,
    proxy: {
      // 브라우저의 /api/* 요청을 백엔드로 그대로 전달한다 (백엔드 라우트 자체가 /api 프리픽스를 씀).
      // 예) /api/auth/login  ->  localhost:8080/api/auth/login  (같은 출처처럼 보여 CORS 없음)
      '/api': {
        target: proxyTarget,
        changeOrigin: true,
      },
    },
  },
  plugins: [react()],
})
