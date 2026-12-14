import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { Icon } from "@/components/Icon";
import { NewsDetailModal } from "@/components/NewsDetailModal";
import { formatCount, initial, timeAgo } from "@/lib/format";
import { cx, useFetch } from "@/lib/hooks";
import { http } from "@/lib/http";
import type { NewsItem, PageResponse, PostSummary } from "@/lib/types";
import s from "./BoardPage.module.css";

const PAGE_SIZE = 10;
const SORTS = [
  { value: "new", label: "최신순" },
  { value: "old", label: "오래된순" },
] as const;
type Sort = (typeof SORTS)[number]["value"];

const isNew = (date: string) => Date.now() - new Date(date).getTime() < 24 * 3600 * 1000;
const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/** 페이지 번호는 처음·끝과 현재 주변만 보여준다 (1 … 4 5 6 … 200) */
function pageWindow(cur: number, count: number): (number | string)[] {
  const nums = [...new Set([1, count, cur - 2, cur - 1, cur, cur + 1, cur + 2])]
    .filter((x) => x >= 1 && x <= count)
    .sort((a, b) => a - b);
  const out: (number | string)[] = [];
  nums.forEach((x, i) => {
    const prev = nums[i - 1];
    if (prev !== undefined && x - prev > 1) out.push(`gap-${x}`);
    out.push(x);
  });
  return out;
}

export default function BoardPage() {
  // 검색어·정렬·페이지는 URL이 기준이다(뒤로 가기·공유해도 같은 목록)
  const [params, setParams] = useSearchParams();
  const appliedQuery = params.get("q")?.trim() ?? "";
  const sort: Sort = params.get("sort") === "old" ? "old" : "new";
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "", 10) || 1);

  const [query, setQuery] = useState(appliedQuery);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);

  function update(next: { q?: string; sort?: Sort; page?: number }) {
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        const set = (k: string, v: string | undefined) => (v ? p.set(k, v) : p.delete(k));
        if ("q" in next) set("q", next.q);
        if ("sort" in next) set("sort", next.sort === "old" ? "old" : undefined);
        // 검색어나 정렬이 바뀌면 첫 페이지로
        set("page", next.page && next.page > 1 ? String(next.page) : undefined);
        return p;
      },
      { replace: true },
    );
  }

  // 타이핑이 멈추면 300ms 뒤 검색
  useEffect(() => {
    const q = query.trim();
    if (q === appliedQuery) return;
    const t = setTimeout(() => update({ q }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const listQuery = useFetch(`${appliedQuery}|${sort}|${page}|${reloadKey}`, (signal) =>
    http
      .get<PageResponse<PostSummary>>("/posts", {
        signal,
        params: { page: page - 1, size: PAGE_SIZE, sort, ...(appliedQuery && { q: appliedQuery }) },
      })
      .then((r) => r.data),
  );
  const headlines =
    useFetch("headlines", (signal) =>
      http.get<PageResponse<NewsItem>>("/news", { signal, params: { size: 5 } }).then((r) => r.data.items),
    ).data ?? [];

  const loading = listQuery.loading;
  const loadError = !!listQuery.error;
  const posts = listQuery.data?.items ?? [];
  const total = listQuery.data?.total ?? 0;
  const pageCount = Math.max(1, listQuery.data?.totalPages ?? 1);

  // 글이 지워져 페이지가 줄었으면 마지막 페이지로
  useEffect(() => {
    if (listQuery.data && page > pageCount) update({ page: pageCount });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listQuery.data, page, pageCount]);

  const pages = useMemo(() => pageWindow(page, pageCount), [page, pageCount]);

  function clearSearch() {
    setQuery("");
    update({ q: "" });
  }

  return (
    <div className={cx("container", s.page)}>
      <div className={s.pageHead} data-enter>
        <div>
          <h1 className={s.pageTitle}>투자 자유게시판</h1>
          <p className={s.pageSub}>오늘 뉴스에 대한 생각, 투자 아이디어를 자유롭게 나눠보세요.</p>
        </div>
        <Link to="/board/write" className="btn btn-primary">
          <Icon name="pencil" />
          글쓰기
        </Link>
      </div>

      <div className={s.layout}>
        <section className={cx("card", s.board)} aria-labelledby="board-list-title">
          <h2 id="board-list-title" className="sr-only">
            게시글 목록
          </h2>

          <div className={s.boardToolbar}>
            <label className={s.search}>
              <span className="sr-only">게시글 검색</span>
              <Icon name="search" size={18} className={s.searchIcon} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                type="search"
                name="q"
                autoComplete="off"
                className={cx("input", s.searchInput)}
                placeholder="제목, 내용, 작성자 검색…"
              />
            </label>
            <div className={s.sort} role="group" aria-label="정렬">
              {SORTS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={sort === opt.value}
                  className={cx(s.sortBtn, sort === opt.value && s.active)}
                  onClick={() => update({ sort: opt.value })}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {!loading && (total > 0 || appliedQuery) && (
            <p className={cx(s.count, "num")} aria-live="polite">
              {appliedQuery ? `검색 결과 ${formatCount(total)}건` : `전체 ${formatCount(total)}건`}
            </p>
          )}

          {loading ? (
            <div aria-busy="true" aria-label="게시글 불러오는 중">
              {Array.from({ length: 5 }, (_, n) => (
                <div key={n} className={s.rowSkeleton}>
                  <div className="skeleton" style={{ width: 40, height: 40, borderRadius: "50%" }} />
                  <div style={{ flex: 1 }}>
                    <div className="skeleton" style={{ width: "60%", height: 16 }} />
                    <div className="skeleton" style={{ width: "35%", height: 12, marginTop: 8 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div className="state" role="alert">
              <Icon name="alert-triangle" />
              <p className="state-title">게시글을 불러오지 못했어요</p>
              <p>잠시 후 다시 시도해주세요.</p>
              <button type="button" className="btn btn-ghost" onClick={() => setReloadKey((k) => k + 1)}>
                <Icon name="refresh" />
                다시 시도
              </button>
            </div>
          ) : posts.length === 0 && !appliedQuery ? (
            <div className="state">
              <Icon name="inbox" />
              <p className="state-title">아직 등록된 글이 없어요</p>
              <p>첫 번째 글을 남겨보세요.</p>
              <Link to="/board/write" className="btn btn-ghost">
                글쓰기
              </Link>
            </div>
          ) : posts.length === 0 ? (
            <div className="state">
              <Icon name="search" />
              <p className="state-title">‘{appliedQuery}’에 맞는 글이 없어요</p>
              <button type="button" className="btn btn-ghost" onClick={clearSearch}>
                검색어 지우기
              </button>
            </div>
          ) : (
            <ul className={s.postList}>
              {posts.map((post) => (
                <li key={post.id}>
                  <Link to={`/board/${post.id}`} className={s.postRow}>
                    <span className="avatar" aria-hidden="true">
                      {initial(post.author?.name)}
                    </span>
                    <span className={s.postMain}>
                      <span className={s.postTitle}>
                        {isNew(post.createdAt) && (
                          <span className={s.newBadge}>
                            N<span className="sr-only">(새 글)</span>
                          </span>
                        )}
                        {post.title}
                      </span>
                      {post.preview && <span className={s.postPreview}>{oneLine(post.preview)}</span>}
                      <span className={s.postMeta}>
                        <span className={s.author}>{post.author?.name || "알 수 없음"}</span>
                        <span aria-hidden="true">·</span>
                        <time className="num" dateTime={post.createdAt}>
                          {timeAgo(post.createdAt)}
                        </time>
                        {post.commentCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="num">댓글 {post.commentCount}</span>
                          </>
                        )}
                      </span>
                    </span>
                    <Icon name="arrow-right" size={18} className={s.chev} />
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {!loading && pageCount > 1 && (
            <nav className={s.pager} aria-label="페이지">
              <button
                type="button"
                className="icon-btn"
                disabled={page === 1}
                aria-label="이전 페이지"
                onClick={() => update({ page: page - 1 })}
              >
                <Icon name="arrow-left" size={18} />
              </button>
              {pages.map((n) =>
                typeof n === "string" ? (
                  <span key={n} className={s.pageGap} aria-hidden="true">
                    …
                  </span>
                ) : (
                  <button
                    key={n}
                    type="button"
                    className={cx(s.pageBtn, "num", n === page && s.active)}
                    aria-current={n === page ? "page" : undefined}
                    onClick={() => update({ page: n })}
                  >
                    {n}
                  </button>
                ),
              )}
              <button
                type="button"
                className="icon-btn"
                disabled={page === pageCount}
                aria-label="다음 페이지"
                onClick={() => update({ page: page + 1 })}
              >
                <Icon name="arrow-right" size={18} />
              </button>
            </nav>
          )}
        </section>

        <aside className={s.side}>
          <section className={cx("card", s.sideCard)} aria-labelledby="headline-title">
            <h2 id="headline-title" className={s.sideTitle}>
              <Icon name="newspaper" size={18} />
              오늘의 헤드라인
            </h2>
            {headlines.length ? (
              <ol className={s.headlines}>
                {headlines.map((n, i) => (
                  <li key={n.id}>
                    <button type="button" className={s.headlineBtn} onClick={() => setSelectedNews(n)}>
                      <span className={cx(s.rank, "num")}>{i + 1}</span>
                      <span className={s.headlineText}>{n.title}</span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className={s.sideEmpty}>수집된 뉴스가 아직 없어요.</p>
            )}
            <Link to="/" className={s.sideMore}>
              뉴스 전체 보기
              <Icon name="arrow-right" size={15} />
            </Link>
          </section>

          <section className={cx("card", s.sideCard, s.guide)} aria-labelledby="guide-title">
            <h2 id="guide-title" className={s.sideTitle}>
              <Icon name="info" size={18} />
              이용 안내
            </h2>
            <ul className={s.guideList}>
              <li>특정 종목 매수·매도 권유, 리딩방 홍보 글은 삭제될 수 있어요.</li>
              <li>내가 쓴 글과 댓글만 삭제할 수 있어요.</li>
              <li>투자 판단의 책임은 본인에게 있어요.</li>
            </ul>
          </section>
        </aside>
      </div>

      {selectedNews && <NewsDetailModal post={selectedNews} onClose={() => setSelectedNews(null)} />}
    </div>
  );
}
