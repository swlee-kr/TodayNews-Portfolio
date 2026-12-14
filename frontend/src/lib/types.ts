/** 백엔드 응답 모양. 서버의 record/DTO와 필드 이름을 그대로 맞춘다. */

export type Role = "USER" | "ADMIN";

export interface User {
  id: number;
  email: string;
  name: string;
  role: Role;
}

export interface PageResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  totalPages: number;
  hasNext: boolean;
}

export const NEWS_CATEGORIES = ["정치", "경제", "마켓", "산업", "세계"] as const;
export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

export interface NewsItem {
  id: number;
  title: string;
  link: string | null;
  source: string | null;
  category: string;
  pubDate: string | null;
  summarizedContent: string | null;
}

/** /api/news/counts: {"전체": n, "정치": n, ...} */
export type NewsCounts = Record<string, number>;

export interface Author {
  id: number;
  name: string;
}

export interface PostSummary {
  id: number;
  title: string;
  preview: string | null;
  author: Author | null;
  createdAt: string;
  commentCount: number;
}

export interface PostDetail {
  id: number;
  title: string;
  content: string;
  author: Author | null;
  createdAt: string;
}

export interface Comment {
  id: number;
  content: string;
  authorName: string;
  createdAt: string;
}

/* ── 관리자 ── */
export interface CollectStatus {
  running: boolean;
  lastStartedAt: string | null;
  lastFinishedAt: string | null;
  lastSavedCount: number;
}

export interface AdminStats {
  totals: {
    users: number;
    admins: number;
    posts: number;
    comments: number;
    news: number;
    newsWithoutSummary: number;
  };
  newsByCategory: Record<string, number>;
  last7Days: { date: string; signups: number; posts: number }[];
  collect: CollectStatus;
}

export interface AdminUserRow {
  id: number;
  email: string;
  name: string;
  role: Role;
  createdAt: string;
  postCount: number;
  commentCount: number;
}

export interface AdminPostRow {
  id: number;
  title: string;
  authorName: string;
  createdAt: string;
  commentCount: number;
}

export interface AdminNewsRow {
  id: number;
  title: string;
  category: string;
  source: string | null;
  pubDate: string | null;
  link: string | null;
  summarized: boolean;
}
