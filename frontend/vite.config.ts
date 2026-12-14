import { fileURLToPath, URL } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // VITE_ 접두사가 없는 값은 화면 코드에 들어가지 않고 개발 서버 설정에만 쓰인다
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  return {
    plugins: [react()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    css: {
      // 컴포넌트 CSS는 *.module.css로 나눠 클래스 이름이 서로 겹치지 않게 한다
      modules: { localsConvention: "camelCaseOnly" },
    },
    server: {
      port: Number(env.PORT || 8080),
      strictPort: true,
      proxy: {
        // 같은 주소로 API를 부르게 해 로그인 쿠키(SameSite=Lax, path=/api)가 그대로 실린다
        "/api": {
          target: env.API_PROXY_TARGET || "http://localhost:8000",
          changeOrigin: true,
        },
      },
    },
  };
});
