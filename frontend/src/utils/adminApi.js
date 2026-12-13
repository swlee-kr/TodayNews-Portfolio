import { http, errorMessage as baseMessage } from "@/utils/http";

/** 서버 오류를 화면에 보여줄 한 줄 문장으로 바꾼다. */
export function errorMessage(err) {
  if (err?.response?.status === 403) return "관리자 계정만 볼 수 있어요.";
  return baseMessage(err);
}

const client = () => ({
  get: (p) => http.get(`/admin${p}`),
  post: (p, body) => http.post(`/admin${p}`, body),
  patch: (p, body) => http.patch(`/admin${p}`, body),
  delete: (p) => http.delete(`/admin${p}`),
});

export const adminApi = {
  stats: () => client().get("/stats").then((r) => r.data),
  users: () => client().get("/users").then((r) => r.data),
  changeRole: (id, role) => client().patch(`/users/${id}/role`, { role }).then((r) => r.data),
  posts: () => client().get("/posts").then((r) => r.data),
  deletePost: (id) => client().delete(`/posts/${id}`),
  news: () => client().get("/news").then((r) => r.data),
  deleteNews: (id) => client().delete(`/news/${id}`),
  collectNews: () => client().post("/news/collect").then((r) => r.data),
  collectStatus: () => client().get("/news/collect").then((r) => r.data),
};

export const GRAFANA_URL = import.meta.env.VITE_GRAFANA_URL || "http://localhost:3000";
export const PROMETHEUS_URL = import.meta.env.VITE_PROMETHEUS_URL || "http://localhost:9090";
