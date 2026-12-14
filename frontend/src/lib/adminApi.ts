import { errorMessage as baseMessage, http, statusOf } from "./http";
import type { AdminNewsRow, AdminPostRow, AdminStats, AdminUserRow, CollectStatus, Role } from "./types";

/** 서버 오류를 화면에 보여줄 한 줄 문장으로 바꾼다. */
export function adminErrorMessage(err: unknown): string {
  if (statusOf(err) === 403) return "관리자 계정만 볼 수 있어요.";
  return baseMessage(err);
}

const get = <T>(path: string) => http.get<T>(`/admin${path}`).then((r) => r.data);

export const adminApi = {
  stats: () => get<AdminStats>("/stats"),
  users: () => get<AdminUserRow[]>("/users"),
  changeRole: (id: number, role: Role) =>
    http.patch<AdminUserRow>(`/admin/users/${id}/role`, { role }).then((r) => r.data),
  posts: () => get<AdminPostRow[]>("/posts"),
  deletePost: (id: number) => http.delete(`/admin/posts/${id}`),
  news: () => get<AdminNewsRow[]>("/news"),
  deleteNews: (id: number) => http.delete(`/admin/news/${id}`),
  collectNews: () => http.post<CollectStatus>("/admin/news/collect").then((r) => r.data),
  collectStatus: () => get<CollectStatus>("/news/collect"),
};

export const GRAFANA_URL = import.meta.env.VITE_GRAFANA_URL || "http://localhost:3000";
export const PROMETHEUS_URL = import.meta.env.VITE_PROMETHEUS_URL || "http://localhost:9090";
