import axios, { isAxiosError } from "axios";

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

let onUnauthorized: () => void = () => {};

/** 로그인이 만료됐을 때 할 일을 등록한다(auth 모듈이 화면의 로그인 상태를 지운다). */
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

// /auth 요청의 401은 원래 의미(로그인 실패·미로그인)대로 화면이 처리한다
http.interceptors.response.use(undefined, (error: unknown) => {
  if (isAxiosError(error)) {
    const url = error.config?.url ?? "";
    if (error.response?.status === 401 && !url.startsWith("/auth/")) onUnauthorized();
  }
  return Promise.reject(error);
});

export function statusOf(err: unknown): number | undefined {
  return isAxiosError(err) ? err.response?.status : undefined;
}

/** 서버가 보낸 message가 있으면 그 문장 */
export function serverMessage(err: unknown): string | undefined {
  if (!isAxiosError(err)) return undefined;
  const data: unknown = err.response?.data;
  if (data && typeof data === "object" && "message" in data && typeof data.message === "string") {
    return data.message;
  }
  return undefined;
}

/** 서버 오류를 화면에 보여줄 한 줄 문장으로 바꾼다. */
export function errorMessage(err: unknown, fallback = "서버에 연결하지 못했어요."): string {
  if (statusOf(err) === 401) return "로그인이 필요해요. 다시 로그인해주세요.";
  return serverMessage(err) ?? fallback;
}

/** 요청을 취소해서 난 오류인지(화면을 떠났거나 새 검색으로 바뀐 경우) */
export const isCanceled = axios.isCancel;
