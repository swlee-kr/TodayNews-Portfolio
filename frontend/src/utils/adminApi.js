import axios from "axios";
import { useAuthStore } from "@/stores/auth";

const BASE = `${process.env.VUE_APP_API_BASE_URL || "/api"}/admin`;

function client() {
  const { token } = useAuthStore();
  return axios.create({
    baseURL: BASE,
    headers: { Authorization: `Bearer ${token}` },
  });
}

/** 서버 오류를 화면에 보여줄 한 줄 문장으로 바꾼다. */
export function errorMessage(err) {
  const status = err?.response?.status;
  if (status === 401) return "로그인이 만료됐어요. 다시 로그인해주세요.";
  if (status === 403) return "관리자 계정만 볼 수 있어요.";
  return err?.response?.data?.message || "서버에 연결하지 못했어요.";
}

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

export const GRAFANA_URL = process.env.VUE_APP_GRAFANA_URL || "http://localhost:3000";
export const PROMETHEUS_URL = process.env.VUE_APP_PROMETHEUS_URL || "http://localhost:9090";
