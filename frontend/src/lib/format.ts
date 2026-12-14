// 뉴스 요약 텍스트와 날짜를 화면용으로 바꾸는 헬퍼
import type { NewsItem } from "./types";

export interface SummarySection {
  heading: string;
  lines: string[];
}

function rawSummary(post: Pick<NewsItem, "summarizedContent">): string {
  const text = post.summarizedContent ?? "";
  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === "object" && "심층분석" in parsed) {
      const deep = (parsed as Record<string, unknown>)["심층분석"];
      if (typeof deep === "string") return deep;
    }
  } catch {
    // JSON이 아니면 원문 그대로 사용
  }
  return text;
}

/** "[제목]" 줄을 섹션 제목으로, 나머지를 본문 줄로 묶는다 */
export function parseSummary(post: Pick<NewsItem, "summarizedContent">): SummarySection[] {
  const lines = rawSummary(post)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const sections: SummarySection[] = [];
  let current: SummarySection = { heading: "", lines: [] };
  for (const line of lines) {
    const m = line.match(/^\[(.+?)\]\s*(.*)$/);
    if (m) {
      if (current.heading || current.lines.length) sections.push(current);
      current = { heading: m[1] ?? "", lines: m[2] ? [m[2]] : [] };
    } else {
      current.lines.push(line.replace(/^[-•·]\s*/, ""));
    }
  }
  if (current.heading || current.lines.length) sections.push(current);
  return sections;
}

/** 카드에 보여줄 한두 문장 미리보기 */
export function summaryPreview(post: Pick<NewsItem, "summarizedContent">): string {
  const first = parseSummary(post).find((s) => s.lines.length);
  return first ? first.lines.join(" ") : "";
}

const dateFmt = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });
const dateTimeFmt = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});
const shortDateTimeFmt = new Intl.DateTimeFormat("ko-KR", {
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function toDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value: string | null | undefined, empty = ""): string {
  const d = toDate(value);
  return d ? dateFmt.format(d) : empty;
}

export function formatDateTime(value: string | null | undefined, empty = ""): string {
  const d = toDate(value);
  return d ? dateTimeFmt.format(d) : empty;
}

export function formatShortDateTime(value: string | null | undefined, empty = "-"): string {
  const d = toDate(value);
  return d ? shortDateTimeFmt.format(d) : empty;
}

export function timeAgo(value: string | null | undefined): string {
  const d = toDate(value);
  if (!d) return "";
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "방금 전";
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}일 전`;
  return dateFmt.format(d);
}

export const formatCount = (n: number) => n.toLocaleString("ko-KR");

/** 이름 첫 글자(아바타용) */
export const initial = (name: string | null | undefined) => (name || "?").slice(0, 1);

/** 로그인 뒤 돌아갈 주소. 다른 사이트로 보내는 주소(//evil.example)는 받지 않는다 */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export const loginPath = (next: string) => `/login?next=${encodeURIComponent(next)}`;
