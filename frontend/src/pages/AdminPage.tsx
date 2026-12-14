import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { ConfirmDialog, type ConfirmOptions } from "@/components/ConfirmDialog";
import { Icon, type IconName } from "@/components/Icon";
import { Toast } from "@/components/Toast";
import { adminApi, adminErrorMessage, GRAFANA_URL, PROMETHEUS_URL } from "@/lib/adminApi";
import { useAuth } from "@/lib/auth";
import { formatCount, formatDate, formatShortDateTime, initial } from "@/lib/format";
import { cx, useToast } from "@/lib/hooks";
import { statusOf } from "@/lib/http";
import type { AdminNewsRow, AdminPostRow, AdminStats, AdminUserRow, CollectStatus } from "@/lib/types";
import s from "./AdminPage.module.css";

const TAB_IDS = ["overview", "users", "posts", "news"] as const;
type TabId = (typeof TAB_IDS)[number];
const isTab = (v: string | null): v is TabId => TAB_IDS.includes(v as TabId);

const NEWS_FILTERS = [
  { id: "all", label: "전체" },
  { id: "missing", label: "요약 없음" },
  { id: "done", label: "요약 완료" },
] as const;
type NewsFilter = (typeof NEWS_FILTERS)[number]["id"];

const POLL_MS = 5000;
/** 표는 50줄씩 보여준다(수천 줄을 한 번에 그리면 탭 전환이 느려진다). 검색은 전체에서 한다 */
const ROW_STEP = 50;
const norm = (v: string | null | undefined) => (v ?? "").toLowerCase();

type PendingConfirm = ConfirmOptions & { run: () => Promise<void> };

function dayLabel(iso: string) {
  const d = new Date(iso);
  if (d.toDateString() === new Date().toDateString()) return "오늘";
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function SearchBox({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className={s.search}>
      <Icon name="search" size={18} />
      <span className="sr-only">{label}</span>
      <input
        className="input"
        type="search"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}

function MoreRows({ shown, total, onMore }: { shown: number; total: number; onMore: () => void }) {
  if (shown >= total) return null;
  return (
    <div className={s.moreRows}>
      <button type="button" className="btn btn-ghost btn-sm" onClick={onMore}>
        {ROW_STEP}개 더 보기 ({formatCount(shown)} / {formatCount(total)})
      </button>
    </div>
  );
}

function RowsSkeleton() {
  return (
    <div className={s.rowsSkel} aria-busy="true" aria-label="불러오는 중">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className={cx("skeleton", s.rowSkel)} />
      ))}
    </div>
  );
}

export default function AdminPage() {
  const { user: me } = useAuth();
  const [params, setParams] = useSearchParams();
  const tabParam = params.get("tab");
  const tab: TabId = isTab(tabParam) ? tabParam : "overview";

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[] | null>(null);
  const [posts, setPosts] = useState<AdminPostRow[] | null>(null);
  const [news, setNews] = useState<AdminNewsRow[] | null>(null);
  const [collect, setCollect] = useState<CollectStatus | null>(null);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<PendingConfirm | null>(null);
  const [collecting, setCollecting] = useState(false);
  const [userQuery, setUserQuery] = useState("");
  const [postQuery, setPostQuery] = useState("");
  const [newsFilter, setNewsFilter] = useState<NewsFilter>("all");
  const [limits, setLimits] = useState({ users: ROW_STEP, posts: ROW_STEP, news: ROW_STEP });
  const moreRows = (key: keyof typeof limits) => setLimits((l) => ({ ...l, [key]: l[key] + ROW_STEP }));
  const resetRows = (key: keyof typeof limits) => setLimits((l) => ({ ...l, [key]: ROW_STEP }));
  const { message: toastMessage, show: showToast } = useToast();
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({ overview: null, users: null, posts: null, news: null });

  const refreshStats = useCallback(async () => {
    try {
      const st = await adminApi.stats();
      setStats(st);
      setCollect(st.collect);
    } catch {
      // 목록 작업은 이미 끝났으니 개요 갱신 실패는 조용히 넘긴다
    }
  }, []);

  const fetchAll = () => Promise.all([adminApi.stats(), adminApi.users(), adminApi.posts(), adminApi.news()]);
  const applyAll = ([st, u, p, n]: Awaited<ReturnType<typeof fetchAll>>) => {
    setStats(st);
    setCollect(st.collect);
    setUsers(u);
    setPosts(p);
    setNews(n);
  };

  function loadAll() {
    setError("");
    fetchAll().then(applyAll, (err: unknown) => setError(adminErrorMessage(err)));
  }

  // 화면에 들어올 때 한 번 불러온다
  useEffect(() => {
    let alive = true;
    fetchAll().then(
      (res) => alive && applyAll(res),
      (err: unknown) => alive && setError(adminErrorMessage(err)),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 수집 중이면 끝날 때까지 5초마다 상태를 묻는다(상태가 새로 오면 다음 확인을 예약)
  useEffect(() => {
    if (!collect?.running) return;
    const timer = setTimeout(async () => {
      try {
        const st = await adminApi.collectStatus();
        if (!st.running) {
          showToast(`수집이 끝났어요. 새 뉴스 ${st.lastSavedCount}건`);
          adminApi.news().then(setNews, () => {});
          void refreshStats();
        }
        setCollect(st);
      } catch {
        // 상태를 못 받으면 더 묻지 않는다. 새로고침하면 다시 확인한다
      }
    }, POLL_MS);
    return () => clearTimeout(timer);
  }, [collect, refreshStats, showToast]);

  /* ── 탭 (←/→ 키로 이동) ── */
  const tabs: { id: TabId; label: string; icon: IconName; count?: number }[] = [
    { id: "overview", label: "개요", icon: "dashboard" },
    { id: "users", label: "회원", icon: "users", count: users?.length },
    { id: "posts", label: "게시글", icon: "messages", count: posts?.length },
    { id: "news", label: "뉴스", icon: "newspaper", count: news?.length },
  ];

  function setTab(id: TabId) {
    setParams(id === "overview" ? {} : { tab: id }, { replace: true });
  }

  function onTabKey(e: KeyboardEvent<HTMLButtonElement>) {
    const i = TAB_IDS.indexOf(tab);
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = TAB_IDS[(i + step + TAB_IDS.length) % TAB_IDS.length]!;
    setTab(next);
    tabRefs.current[next]?.focus();
  }

  /* ── 개요 ── */
  const t = stats?.totals;
  const days = stats?.last7Days ?? [];
  const today = days[days.length - 1];
  const perPost = t && t.posts ? (t.comments / t.posts).toFixed(1) : "0";
  const kpis = [
    { label: "전체 회원", value: t?.users ?? 0, sub: `관리자 ${t?.admins ?? 0}명` },
    { label: "게시글", value: t?.posts ?? 0, sub: `오늘 ${today?.posts ?? 0}개` },
    { label: "댓글", value: t?.comments ?? 0, sub: `게시글당 ${perPost}개` },
    { label: "저장된 뉴스", value: t?.news ?? 0, sub: `요약 없음 ${t?.newsWithoutSummary ?? 0}건` },
  ];
  const weekMax = Math.max(1, ...days.flatMap((d) => [d.signups, d.posts]));
  const barHeight = (v: number) => (v ? `${Math.max(6, (v / weekMax) * 100)}%` : "2px");
  const weekSummary = `최근 7일 동안 가입 ${days.reduce((a, d) => a + d.signups, 0)}명, 게시글 ${days.reduce((a, d) => a + d.posts, 0)}개`;
  const categoryRows = useMemo(() => {
    const entries = Object.entries(stats?.newsByCategory ?? {});
    const max = Math.max(1, ...entries.map(([, c]) => c));
    return entries.map(([name, count]) => ({ name, count, pct: (count / max) * 100 }));
  }, [stats]);

  /* ── 목록 필터 ── */
  const filteredUsers = useMemo(() => {
    const q = norm(userQuery.trim());
    return (users ?? []).filter((u) => !q || norm(u.name).includes(q) || norm(u.email).includes(q));
  }, [users, userQuery]);
  const filteredPosts = useMemo(() => {
    const q = norm(postQuery.trim());
    return (posts ?? []).filter((p) => !q || norm(p.title).includes(q) || norm(p.authorName).includes(q));
  }, [posts, postQuery]);
  const filteredNews = useMemo(
    () => (news ?? []).filter((n) => (newsFilter === "all" ? true : newsFilter === "done" ? n.summarized : !n.summarized)),
    [news, newsFilter],
  );

  /* ── 확인이 필요한 작업 ── */
  function askRole(u: AdminUserRow) {
    const toAdmin = u.role !== "ADMIN";
    setConfirm({
      title: toAdmin ? `${u.name}님을 관리자로 지정할까요?` : `${u.name}님의 관리자 권한을 해제할까요?`,
      message: toAdmin ? "관리자는 모든 회원의 게시글과 뉴스를 지울 수 있어요." : "다음 요청부터 관리자 화면에 들어올 수 없어요.",
      confirmLabel: toAdmin ? "관리자 지정" : "권한 해제",
      danger: !toAdmin,
      run: async () => {
        const row = await adminApi.changeRole(u.id, toAdmin ? "ADMIN" : "USER");
        setUsers((list) => list?.map((x) => (x.id === row.id ? row : x)) ?? null);
        showToast(toAdmin ? `${u.name}님을 관리자로 지정했어요.` : `${u.name}님의 관리자 권한을 해제했어요.`);
      },
    });
  }

  function askDeletePost(p: AdminPostRow) {
    setConfirm({
      title: "게시글을 삭제할까요?",
      message: `'${p.title}' 글과 댓글 ${p.commentCount}개가 함께 삭제되고, 되돌릴 수 없어요.`,
      confirmLabel: "삭제",
      danger: true,
      run: async () => {
        await adminApi.deletePost(p.id);
        setPosts((list) => list?.filter((x) => x.id !== p.id) ?? null);
        showToast("게시글을 삭제했어요.");
      },
    });
  }

  function askDeleteNews(n: AdminNewsRow) {
    setConfirm({
      title: "뉴스를 삭제할까요?",
      message: `'${n.title}' 기사가 카드뉴스 목록에서 사라져요. 다음 수집 때 RSS에 남아 있으면 다시 저장될 수 있어요.`,
      confirmLabel: "삭제",
      danger: true,
      run: async () => {
        await adminApi.deleteNews(n.id);
        setNews((list) => list?.filter((x) => x.id !== n.id) ?? null);
        showToast("뉴스를 삭제했어요.");
      },
    });
  }

  function askCollect() {
    setConfirm({
      title: "뉴스를 지금 수집할까요?",
      message: "새 기사마다 AI 요약 API가 호출돼요. 몇 분 걸릴 수 있고, 끝나면 개요에 결과가 표시돼요.",
      confirmLabel: "수집 시작",
      run: async () => {
        setCollecting(true);
        try {
          setCollect(await adminApi.collectNews());
          showToast("수집을 시작했어요.");
        } finally {
          setCollecting(false);
        }
      },
    });
  }

  async function runConfirm() {
    const c = confirm;
    setConfirm(null);
    if (!c) return;
    try {
      await c.run();
      void refreshStats();
    } catch (err) {
      showToast(statusOf(err) === 409 ? "이미 수집이 진행 중이에요." : adminErrorMessage(err));
    }
  }

  // 보이는 탭의 표만 그린다(회원·게시글·뉴스 표를 합치면 수천 줄이라 탭을 바꿀 때마다 모두 다시 그리지 않게)
  const panel = (id: TabId) => ({
    id: `panel-${id}`,
    role: "tabpanel",
    "aria-labelledby": `tab-${id}`,
    className: s.panel,
    hidden: tab !== id,
  });

  return (
    <div className={cx("container", s.admin)}>
      <header className={s.pageHead} data-enter>
        <div>
          <p className={s.eyebrow}>
            <Icon name="shield" size={16} /> 관리자
          </p>
          <h1 className={s.pageTitle}>서비스 운영</h1>
          <p className={s.pageDesc}>회원·게시글·뉴스를 관리하고, 서버 상태는 Grafana에서 확인합니다.</p>
        </div>
        <a className="btn btn-ghost" href={GRAFANA_URL} target="_blank" rel="noopener noreferrer">
          <Icon name="activity" />
          Grafana 대시보드
          <span className="sr-only">(새 창)</span>
        </a>
      </header>

      <div className={s.tabs} role="tablist" aria-label="관리 메뉴">
        {tabs.map((tb) => (
          <button
            key={tb.id}
            ref={(el) => {
              tabRefs.current[tb.id] = el;
            }}
            id={`tab-${tb.id}`}
            type="button"
            className={s.tab}
            role="tab"
            aria-selected={tab === tb.id}
            aria-controls={`panel-${tb.id}`}
            tabIndex={tab === tb.id ? 0 : -1}
            onClick={() => setTab(tb.id)}
            onKeyDown={onTabKey}
          >
            <Icon name={tb.icon} size={18} />
            {tb.label}
            {tb.count != null && <span className={s.tabCount}>{tb.count}</span>}
          </button>
        ))}
      </div>

      {error && (
        <p className={s.banner} role="alert">
          <Icon name="alert-triangle" size={18} />
          {error}
          <button type="button" className="btn btn-ghost btn-sm" onClick={loadAll}>
            다시 시도
          </button>
        </p>
      )}

      {/* 개요 */}
      <section {...panel("overview")}>
        {tab === "overview" && (
          <>
            <div className={s.kpis}>
              {kpis.map((k) => (
                <div key={k.label} className={cx("card", s.kpi)}>
                  <span className={s.kpiLabel}>{k.label}</span>
                  <strong className={cx(s.kpiValue, !stats && s.skeletonText)}>{stats ? formatCount(k.value) : ""}</strong>
                  <span className={s.kpiSub}>{stats ? k.sub : " "}</span>
                </div>
              ))}
            </div>

            <div className={s.overviewGrid}>
              <div className={cx("card", s.block)}>
                <div className={s.blockHead}>
                  <h2 className={s.blockTitle}>최근 7일 활동</h2>
                  <div className={s.legend} aria-hidden="true">
                    <span>
                      <i className={cx(s.dot, s.signup)} />
                      가입
                    </span>
                    <span>
                      <i className={cx(s.dot, s.post)} />
                      게시글
                    </span>
                  </div>
                </div>
                {stats ? (
                  <div className={s.bars} role="img" aria-label={weekSummary}>
                    {days.map((d) => (
                      <div key={d.date} className={s.barCol}>
                        <div className={s.barPair}>
                          <div className={cx(s.bar, s.signup)} style={{ height: barHeight(d.signups) }}>
                            {d.signups > 0 && <span className={s.barVal}>{d.signups}</span>}
                          </div>
                          <div className={cx(s.bar, s.post)} style={{ height: barHeight(d.posts) }}>
                            {d.posts > 0 && <span className={s.barVal}>{d.posts}</span>}
                          </div>
                        </div>
                        <span className={s.barLabel}>{dayLabel(d.date)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={cx("skeleton", s.chartSkel)} />
                )}
              </div>

              <div className={cx("card", s.block)}>
                <h2 className={s.blockTitle}>카테고리별 뉴스</h2>
                {!stats ? (
                  <div className={cx("skeleton", s.chartSkel)} />
                ) : categoryRows.length ? (
                  <ul className={s.catList}>
                    {categoryRows.map((c) => (
                      <li key={c.name} className={s.catRow}>
                        <span className="chip" data-cat={c.name}>
                          {c.name}
                        </span>
                        <span className={s.catTrack}>
                          <span className={s.catFill} data-cat={c.name} style={{ width: `${c.pct}%` }} />
                        </span>
                        <span className={s.catNum}>{c.count}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={s.muted}>아직 수집된 뉴스가 없어요.</p>
                )}
              </div>

              <div className={cx("card", s.block)}>
                <h2 className={s.blockTitle}>뉴스 수집</h2>
                <p className={s.muted}>연합뉴스 RSS 5개 분야를 읽고, 새 기사만 AI로 요약해 저장합니다. 기사 수만큼 요약 API가 호출돼요.</p>
                <dl className={s.collectMeta}>
                  <div>
                    <dt>상태</dt>
                    <dd>
                      <span className={cx(s.status, collect?.running && s.running)}>{collect?.running ? "수집 중" : "대기"}</span>
                    </dd>
                  </div>
                  <div>
                    <dt>마지막 실행</dt>
                    <dd>{collect?.lastFinishedAt ? formatShortDateTime(collect.lastFinishedAt) : "기록 없음"}</dd>
                  </div>
                  {collect?.lastFinishedAt && (
                    <div>
                      <dt>새로 저장</dt>
                      <dd>{collect.lastSavedCount}건</dd>
                    </div>
                  )}
                </dl>
                <button type="button" className="btn btn-primary" disabled={collect?.running || collecting} onClick={askCollect}>
                  {collect?.running ? <span className="spinner sm" aria-hidden="true" /> : <Icon name="download" />}
                  {collect?.running ? "수집 중…" : "지금 수집"}
                </button>
              </div>

              <div className={cx("card", s.block)}>
                <h2 className={s.blockTitle}>모니터링</h2>
                <p className={s.muted}>
                  백엔드가 Micrometer로 남긴 지표를 Prometheus가 15초마다 모으고, Grafana가 요청량·응답 시간·오류율·JVM 상태를 그립니다.
                </p>
                <ul className={s.links}>
                  <li>
                    <a href={GRAFANA_URL} target="_blank" rel="noopener noreferrer">
                      <Icon name="activity" size={18} />
                      <span>
                        <strong>Grafana</strong>
                        <small>서비스 모니터링 대시보드</small>
                      </span>
                      <Icon name="external-link" size={16} className={s.ext} />
                      <span className="sr-only">(새 창)</span>
                    </a>
                  </li>
                  <li>
                    <a href={PROMETHEUS_URL} target="_blank" rel="noopener noreferrer">
                      <Icon name="dashboard" size={18} />
                      <span>
                        <strong>Prometheus</strong>
                        <small>수집 대상 상태와 원본 지표</small>
                      </span>
                      <Icon name="external-link" size={16} className={s.ext} />
                      <span className="sr-only">(새 창)</span>
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </>
        )}
      </section>

      {/* 회원 */}
      <section {...panel("users")}>
        {tab === "users" && (
          <>
            <div className={cx("card", s.tableCard)}>
              <div className={s.tableTools}>
                <SearchBox label="회원 검색" value={userQuery} onChange={(v) => { setUserQuery(v); resetRows("users"); }} placeholder="이름 또는 이메일 검색…" />
                <span className={s.count}>{filteredUsers.length}명</span>
              </div>
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th scope="col">회원</th>
                      <th scope="col">권한</th>
                      <th scope="col" className={cx("num", s.numCell)}>게시글</th>
                      <th scope="col" className={cx("num", s.numCell)}>댓글</th>
                      <th scope="col">가입일</th>
                      <th scope="col" className={s.act}>
                        <span className="sr-only">작업</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.slice(0, limits.users).map((u) => {
                      const isMe = u.email === me?.email;
                      return (
                        <tr key={u.id}>
                          <td>
                            <div className={s.who}>
                              <span className={s.avatar} aria-hidden="true">
                                {initial(u.name)}
                              </span>
                              <span className={s.whoText}>
                                <strong>{u.name}</strong>
                                <small>{u.email}</small>
                              </span>
                            </div>
                          </td>
                          <td>
                            <span className={cx(s.role, u.role === "ADMIN" && s.admin)}>{u.role === "ADMIN" ? "관리자" : "회원"}</span>
                          </td>
                          <td className={cx("num", s.numCell)}>{u.postCount}</td>
                          <td className={cx("num", s.numCell)}>{u.commentCount}</td>
                          <td className={s.date}>{formatDate(u.createdAt, "-")}</td>
                          <td className={s.act}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              disabled={isMe}
                              title={isMe ? "내 권한은 바꿀 수 없어요" : undefined}
                              onClick={() => askRole(u)}
                            >
                              {u.role === "ADMIN" ? "권한 해제" : "관리자 지정"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <MoreRows shown={limits.users} total={filteredUsers.length} onMore={() => moreRows("users")} />
                {users && !filteredUsers.length && <p className={s.stateRow}>검색 결과가 없어요.</p>}
                {!users && <RowsSkeleton />}
              </div>
            </div>
          </>
        )}
      </section>

      {/* 게시글 */}
      <section {...panel("posts")}>
        {tab === "posts" && (
          <>
            <div className={cx("card", s.tableCard)}>
              <div className={s.tableTools}>
                <SearchBox label="게시글 검색" value={postQuery} onChange={(v) => { setPostQuery(v); resetRows("posts"); }} placeholder="제목 또는 작성자 검색…" />
                <span className={s.count}>{filteredPosts.length}개</span>
              </div>
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th scope="col">제목</th>
                      <th scope="col">작성자</th>
                      <th scope="col" className={cx("num", s.numCell)}>댓글</th>
                      <th scope="col">작성일</th>
                      <th scope="col" className={s.act}>
                        <span className="sr-only">작업</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPosts.slice(0, limits.posts).map((p) => (
                      <tr key={p.id}>
                        <td className={s.titleCell}>
                          <Link to={`/board/${p.id}`}>{p.title}</Link>
                        </td>
                        <td>{p.authorName}</td>
                        <td className={cx("num", s.numCell)}>{p.commentCount}</td>
                        <td className={s.date}>{formatShortDateTime(p.createdAt)}</td>
                        <td className={s.act}>
                          <button type="button" className="icon-btn danger" aria-label={`'${p.title}' 삭제`} onClick={() => askDeletePost(p)}>
                            <Icon name="trash" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <MoreRows shown={limits.posts} total={filteredPosts.length} onMore={() => moreRows("posts")} />
                {posts && !filteredPosts.length && (
                  <p className={s.stateRow}>{posts.length ? "검색 결과가 없어요." : "아직 게시글이 없어요."}</p>
                )}
                {!posts && <RowsSkeleton />}
              </div>
            </div>
          </>
        )}
      </section>

      {/* 뉴스 */}
      <section {...panel("news")}>
        {tab === "news" && (
          <>
            <div className={cx("card", s.tableCard)}>
              <div className={s.tableTools}>
                <div className={s.seg} role="group" aria-label="요약 상태">
                  {NEWS_FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={s.segBtn}
                      aria-pressed={newsFilter === f.id}
                      onClick={() => {
                        setNewsFilter(f.id);
                        resetRows("news");
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <span className={s.count}>{filteredNews.length}건</span>
              </div>
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th scope="col">분야</th>
                      <th scope="col">제목</th>
                      <th scope="col">AI 요약</th>
                      <th scope="col">발행</th>
                      <th scope="col" className={s.act}>
                        <span className="sr-only">작업</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredNews.slice(0, limits.news).map((n) => (
                      <tr key={n.id}>
                        <td>
                          <span className="chip" data-cat={n.category}>
                            {n.category}
                          </span>
                        </td>
                        <td className={s.titleCell}>
                          {n.link ? (
                            <a href={n.link} target="_blank" rel="noopener noreferrer">
                              {n.title}
                            </a>
                          ) : (
                            n.title
                          )}
                        </td>
                        <td>
                          <span className={cx(s.sum, !n.summarized && s.missing)}>{n.summarized ? "완료" : "없음"}</span>
                        </td>
                        <td className={s.date}>{formatShortDateTime(n.pubDate)}</td>
                        <td className={s.act}>
                          <button type="button" className="icon-btn danger" aria-label={`'${n.title}' 삭제`} onClick={() => askDeleteNews(n)}>
                            <Icon name="trash" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <MoreRows shown={limits.news} total={filteredNews.length} onMore={() => moreRows("news")} />
                {news && !filteredNews.length && <p className={s.stateRow}>해당하는 뉴스가 없어요.</p>}
                {!news && <RowsSkeleton />}
              </div>
            </div>
          </>
        )}
      </section>

      <Toast message={toastMessage} />
      {confirm && <ConfirmDialog {...confirm} onConfirm={runConfirm} onCancel={() => setConfirm(null)} />}
    </div>
  );
}
