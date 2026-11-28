import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  define: {
    // Footer의 빌드 날짜와 과제 진행 여부(src/data/projects.ts)에 쓰인다. build:pages는 브라우저용과
    // 프리렌더용을 따로 빌드하므로 날짜를 BUILD_DATE로 한 번만 정해 넘긴다 — 두 빌드가 자정(UTC)을
    // 사이에 두면 서로 다른 날짜가 박혀 모든 페이지의 하이드레이션이 어긋난다.
    __BUILD_DATE__: JSON.stringify(process.env.BUILD_DATE || new Date().toISOString().slice(0, 10)),
  },
  ssr: {
    // 빌드 시 프리렌더(src/entry-server.tsx)용. react-helmet-async는 CommonJS라 Node ESM에서
    // named import가 깨지므로 SSR 번들에 함께 묶는다.
    noExternal: ['react-helmet-async'],
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    // 프리렌더용 빌드(dist-ssr)에는 entry-server.js만 있으면 된다 — public/(2MB 남짓)까지 복사하지 않는다
    copyPublicDir: !isSsrBuild,
  },
}));
