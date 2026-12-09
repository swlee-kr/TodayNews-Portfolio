// 뉴스 요약 텍스트를 화면용 구조로 바꾸는 헬퍼

function rawSummary(post) {
  let summary = post?.summarizedContent || "";
  try {
    const parsed = JSON.parse(summary);
    summary = parsed["심층분석"] || summary;
  } catch (e) {
    // JSON이 아니면 원문 그대로 사용
  }
  return typeof summary === "string" ? summary : "";
}

// "[제목]" 줄을 섹션 제목으로, 나머지를 본문 줄로 묶는다
export function parseSummary(post) {
  const lines = rawSummary(post)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const sections = [];
  let current = { heading: "", lines: [] };
  for (const line of lines) {
    const m = line.match(/^\[(.+?)\]\s*(.*)$/);
    if (m) {
      if (current.heading || current.lines.length) sections.push(current);
      current = { heading: m[1], lines: m[2] ? [m[2]] : [] };
    } else {
      current.lines.push(line.replace(/^[-•·]\s*/, ""));
    }
  }
  if (current.heading || current.lines.length) sections.push(current);
  return sections;
}

// 카드에 보여줄 한두 문장 미리보기
export function summaryPreview(post) {
  const first = parseSummary(post).find((s) => s.lines.length);
  return first ? first.lines.join(" ") : "";
}

const dateFmt = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function formatDate(dateString) {
  if (!dateString) return "";
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return "";
  return dateFmt.format(d);
}

export function timeAgo(dateString) {
  if (!dateString) return "";
  const d = new Date(dateString);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (Number.isNaN(diff)) return "";
  if (diff < 60) return "방금 전";
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}일 전`;
  return formatDate(dateString);
}
