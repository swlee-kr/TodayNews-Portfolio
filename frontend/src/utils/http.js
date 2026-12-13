import axios from "axios";
import { useAuthStore } from "@/stores/auth";

/**
 * 모든 API 호출이 쓰는 클라이언트.
 * 로그인 토큰은 서버가 내려준 HttpOnly 쿠키에 있어 스크립트가 다루지 않는다. 브라우저가 알아서 실어 보낸다.
 * X-Requested-With는 서버의 CSRF 검사용 헤더다(다른 사이트의 폼은 이 헤더를 붙일 수 없다).
 */
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  withCredentials: true,
  headers: { "X-Requested-With": "XMLHttpRequest" },
});

// 로그인이 만료되면 화면의 로그인 상태도 지운다(/auth 요청의 401은 원래 의미대로 화면이 처리)
http.interceptors.response.use(undefined, (error) => {
  const url = error.config?.url || "";
  if (error.response?.status === 401 && !url.startsWith("/auth/")) {
    useAuthStore().clear();
  }
  return Promise.reject(error);
});

/** 서버 오류를 화면에 보여줄 한 줄 문장으로 바꾼다. */
export function errorMessage(err, fallback = "서버에 연결하지 못했어요.") {
  const status = err?.response?.status;
  if (status === 401) return "로그인이 필요해요. 다시 로그인해주세요.";
  return err?.response?.data?.message || fallback;
}
