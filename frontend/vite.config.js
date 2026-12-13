import { fileURLToPath, URL } from "node:url";
import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig(({ mode }) => {
  // VITE_ 접두사가 없는 값은 화면 코드에 들어가지 않고 개발 서버 설정에만 쓰인다
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  return {
    plugins: [vue()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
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
