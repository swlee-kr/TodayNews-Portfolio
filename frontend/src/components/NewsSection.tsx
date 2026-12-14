import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { formatCount, summaryPreview, timeAgo } from "@/lib/format";
import { cx, useFetch } from "@/lib/hooks";
import { http } from "@/lib/http";
import { NEWS_CATEGORIES, type NewsCounts, type NewsItem, type PageResponse } from "@/lib/types";
import { Icon } from "./Icon";
import { NewsDetailModal } from "./NewsDetailModal";
import s from "./NewsSection.module.css";

const PAGE_SIZE = 24;
const CATEGORIES = ["전체", ...NEWS_CATEGORIES] as const;
type Category = (typeof CATEGORIES)[number];
const isCategory = (v: string | null): v is Category => CATEGORIES.includes(v as Category);
const LOAD_ERROR = "서버 상태를 확인한 뒤 다시 시도해주세요.";

interface MoreState {
  key: string;
  items: NewsItem[];
  total: number;
  page: number;
  hasNext: boolean;
}

/** 카테고리 탭, 검색, 카드뉴스 목록, 더 보기 */
export function NewsSection() {
  const [searchParams, setSearchParams] = useSearchParams();

  // 카테고리·검색어를 URL에 남겨 새로고침·공유해도 같은 화면이 보이게 한다
  const catParam = searchParams.get("cat");
  const [category, setCategory] = useState<Category>(isCategory(catParam) ? catParam : "전체");
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [appliedQuery, setAppliedQuery] = useState(query.trim());

  // 타이핑 중에는 요청을 모아서 보낸다
  useEffect(() => {
    const t = setTimeout(() => setAppliedQuery(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  /** 검색어를 기다리지 않고 바로 비운다(분류를 바꿀 때 요청이 두 번 나가지 않게) */
  function clearQuery() {
    setQuery("");
    setAppliedQuery("");
  }

  const [selected, setSelected] = useState<NewsItem | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [more, setMore] = useState<MoreState | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState("");

  const fetchPage = useCallback(
    (page: number, signal?: AbortSignal) =>
      http
        .get<PageResponse<NewsItem>>("/news", {
          signal,
          params: {
            page,
            size: PAGE_SIZE,
            ...(category !== "전체" && { category }),
            ...(appliedQuery && { q: appliedQuery }),
          },
        })
        .then((r) => r.data),
    [category, appliedQuery],
  );

  // 분류나 검색어가 바뀌면 첫 페이지부터 다시 받는다
  const listKey = `${category}|${appliedQuery}|${reloadKey}`;
  const first = useFetch(listKey, (signal) => fetchPage(0, signal));
  const counts = useFetch("counts", (signal) => http.get<NewsCounts>("/news/counts", { signal }).then((r) => r.data)).data ?? {};

  useEffect(() => {
    const next = new URLSearchParams();
    if (category !== "전체") next.set("cat", category);
    if (appliedQuery) next.set("q", appliedQuery);
    setSearchParams(next, { replace: true });
  }, [category, appliedQuery, setSearchParams]);

  // "더 보기"로 받은 페이지는 지금 목록(listKey)에 속할 때만 이어 붙인다
  const extra = more?.key === listKey ? more : null;
  const items = first.data ? [...first.data.items, ...(extra?.items ?? [])] : [];
  const total = extra?.total ?? first.data?.total ?? 0;
  const hasNext = extra?.hasNext ?? first.data?.hasNext ?? false;
  const lastPage = extra?.page ?? first.data?.page ?? 0;
  const loading = first.loading;
  const error = first.error ? LOAD_ERROR : null;

  async function loadMore() {
    setLoadingMore(true);
    setMoreError("");
    try {
      const data = await fetchPage(lastPage + 1);
      setMore({
        key: listKey,
        items: [...(extra?.items ?? []), ...data.items],
        total: data.total,
        page: data.page,
        hasNext: data.hasNext,
      });
    } catch {
      setMoreError("뉴스를 더 불러오지 못했어요. 다시 눌러주세요.");
    } finally {
      setLoadingMore(false);
    }
  }

  function selectCategory(c: Category) {
    setCategory(c);
    clearQuery();
  }

  return (
    <section className={cx("container", s.news)} aria-labelledby="news-heading">
      <div className={s.toolbar}>
        <div className={s.tabs} role="group" aria-label="뉴스 카테고리">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              className={cx(s.tab, category === c && s.active)}
              onClick={() => selectCategory(c)}
            >
              {c}
              <span className={cx(s.tabCount, "num")}>{formatCount(counts[c] ?? 0)}</span>
            </button>
          ))}
        </div>
        <label className={s.search}>
          <span className="sr-only">전체 뉴스 검색</span>
          <Icon name="search" size={18} className={s.searchIcon} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            name="q"
            autoComplete="off"
            className={cx("input", s.searchInput)}
            placeholder="제목, 요약, 종목으로 검색…"
          />
        </label>
      </div>

      <div className={s.listHead}>
        <h2 id="news-heading" className={s.listTitle}>
          {appliedQuery ? `‘${appliedQuery}’ 검색 결과` : `${category} 뉴스`}
        </h2>
        {!loading && !error && <span className={cx(s.listCount, "num")}>{formatCount(total)}건</span>}
      </div>

      {loading ? (
        // 레이아웃이 흔들리지 않도록 스켈레톤 카드
        <div className={s.grid} aria-busy="true" aria-label="뉴스 불러오는 중">
          {Array.from({ length: 8 }, (_, n) => (
            <div key={n} className={cx("card", s.newsCard, s.skeletonCard)}>
              <div className="skeleton" style={{ width: 64, height: 20 }} />
              <div className="skeleton" style={{ width: "100%", height: 18, marginTop: 16 }} />
              <div className="skeleton" style={{ width: "80%", height: 18, marginTop: 8 }} />
              <div className="skeleton" style={{ width: "100%", height: 14, marginTop: 20 }} />
              <div className="skeleton" style={{ width: "60%", height: 14, marginTop: 8 }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="card state" role="alert">
          <Icon name="alert-triangle" />
          <p className="state-title">뉴스를 불러오지 못했어요</p>
          <p>{error}</p>
          <button type="button" className="btn btn-ghost" onClick={() => setReloadKey((k) => k + 1)}>
            <Icon name="refresh" />
            다시 시도
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="card state">
          <Icon name="inbox" />
          <p className="state-title">{appliedQuery ? "검색 결과가 없어요" : "아직 수집된 뉴스가 없어요"}</p>
          {appliedQuery && (
            <>
              <p>다른 키워드로 검색하거나 카테고리를 바꿔보세요.</p>
              <button type="button" className="btn btn-ghost" onClick={clearQuery}>
                검색어 지우기
              </button>
            </>
          )}
        </div>
      ) : (
        <ul className={s.grid}>
          {items.map((post, i) => {
            const preview = summaryPreview(post);
            return (
              <li key={post.id} className={cx(i === 0 && !appliedQuery && s.lead)}>
                <article className={cx("card", s.newsCard)}>
                  <div className={s.meta}>
                    <span className="chip" data-cat={post.category}>
                      {post.category}
                    </span>
                    <span className={cx(s.time, "num")}>
                      <Icon name="clock" size={13} />
                      {timeAgo(post.pubDate)}
                    </span>
                  </div>
                  <h3 className={s.headline}>
                    <button type="button" className={s.cardLink} onClick={() => setSelected(post)}>
                      {post.title}
                    </button>
                  </h3>
                  {preview && (
                    <p className={s.preview}>
                      <Icon name="sparkles" size={14} className={s.aiMark} />
                      {preview}
                    </p>
                  )}
                  <div className={s.foot}>
                    <span className={s.source}>{post.source || "연합뉴스"}</span>
                    <span className={s.more} aria-hidden="true">
                      AI 요약 보기
                      <Icon name="arrow-right" size={15} />
                    </span>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {!loading && !error && hasNext && (
        <div className={s.moreWrap}>
          <button type="button" className={cx("btn btn-ghost", s.moreBtn)} disabled={loadingMore} onClick={loadMore}>
            {loadingMore && <span className="spinner sm" aria-hidden="true" />}
            {loadingMore ? "불러오는 중…" : `뉴스 더 보기 (${formatCount(items.length)} / ${formatCount(total)})`}
          </button>
          {moreError && (
            <p className="field-error" role="alert">
              {moreError}
            </p>
          )}
        </div>
      )}

      {selected && <NewsDetailModal post={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}
