<template>
  <div class="admin container">
    <header class="page-head" data-enter>
      <div>
        <p class="eyebrow"><AppIcon name="shield" :size="16" /> 관리자</p>
        <h1 class="page-title">서비스 운영</h1>
        <p class="page-desc">회원·게시글·뉴스를 관리하고, 서버 상태는 Grafana에서 확인합니다.</p>
      </div>
      <div class="head-actions">
        <a class="btn btn-ghost" :href="GRAFANA_URL" target="_blank" rel="noopener noreferrer">
          <AppIcon name="activity" />
          Grafana 대시보드
          <span class="sr-only">(새 창)</span>
        </a>
      </div>
    </header>

    <nav class="tabs" role="tablist" aria-label="관리 메뉴">
      <button
        v-for="t in TABS"
        :id="`tab-${t.id}`"
        :key="t.id"
        class="tab"
        role="tab"
        :aria-selected="tab === t.id"
        :aria-controls="`panel-${t.id}`"
        :tabindex="tab === t.id ? 0 : -1"
        @click="setTab(t.id)"
        @keydown="onTabKey"
      >
        <AppIcon :name="t.icon" :size="18" />
        {{ t.label }}
        <span v-if="t.count != null" class="tab-count">{{ t.count }}</span>
      </button>
    </nav>

    <p v-if="error" class="banner" role="alert">
      <AppIcon name="alert-triangle" :size="18" />
      {{ error }}
      <button class="btn btn-ghost btn-sm" @click="loadAll">다시 시도</button>
    </p>

    <!-- 개요 -->
    <section
      v-show="tab === 'overview'"
      id="panel-overview"
      role="tabpanel"
      aria-labelledby="tab-overview"
      class="panel"
    >
      <div class="kpis">
        <div v-for="k in kpis" :key="k.label" class="card kpi">
          <span class="kpi-label">{{ k.label }}</span>
          <strong class="kpi-value" :class="{ 'skeleton-text': !stats }">
            {{ stats ? k.value.toLocaleString("ko-KR") : "" }}
          </strong>
          <span class="kpi-sub">{{ stats ? k.sub : " " }}</span>
        </div>
      </div>

      <div class="overview-grid">
        <div class="card block">
          <div class="block-head">
            <h2 class="block-title">최근 7일 활동</h2>
            <div class="legend" aria-hidden="true">
              <span><i class="dot signup"></i>가입</span>
              <span><i class="dot post"></i>게시글</span>
            </div>
          </div>
          <div v-if="stats" class="bars" role="img" :aria-label="weekSummary">
            <div v-for="d in stats.last7Days" :key="d.date" class="bar-col">
              <div class="bar-pair">
                <div class="bar signup" :style="{ height: barHeight(d.signups) }">
                  <span v-if="d.signups" class="bar-val">{{ d.signups }}</span>
                </div>
                <div class="bar post" :style="{ height: barHeight(d.posts) }">
                  <span v-if="d.posts" class="bar-val">{{ d.posts }}</span>
                </div>
              </div>
              <span class="bar-label">{{ dayLabel(d.date) }}</span>
            </div>
          </div>
          <div v-else class="skeleton chart-skel"></div>
        </div>

        <div class="card block">
          <h2 class="block-title">카테고리별 뉴스</h2>
          <ul v-if="stats && categoryRows.length" class="cat-list">
            <li v-for="c in categoryRows" :key="c.name" class="cat-row">
              <span class="chip" :data-cat="c.name">{{ c.name }}</span>
              <span class="cat-track">
                <span class="cat-fill" :data-cat="c.name" :style="{ width: c.pct + '%' }"></span>
              </span>
              <span class="cat-num">{{ c.count }}</span>
            </li>
          </ul>
          <p v-else-if="stats" class="muted">아직 수집된 뉴스가 없어요.</p>
          <div v-else class="skeleton chart-skel"></div>
        </div>

        <div class="card block collect">
          <h2 class="block-title">뉴스 수집</h2>
          <p class="muted">
            연합뉴스 RSS 5개 분야를 읽고, 새 기사만 AI로 요약해 저장합니다. 기사 수만큼 요약 API가 호출돼요.
          </p>
          <dl class="collect-meta">
            <div>
              <dt>상태</dt>
              <dd>
                <span class="status" :class="{ running: collect?.running }">
                  {{ collect?.running ? "수집 중" : "대기" }}
                </span>
              </dd>
            </div>
            <div>
              <dt>마지막 실행</dt>
              <dd>{{ collect?.lastFinishedAt ? formatDateTime(collect.lastFinishedAt) : "기록 없음" }}</dd>
            </div>
            <div v-if="collect?.lastFinishedAt">
              <dt>새로 저장</dt>
              <dd>{{ collect.lastSavedCount }}건</dd>
            </div>
          </dl>
          <button class="btn btn-primary" :disabled="collect?.running || collecting" @click="askCollect">
            <span v-if="collect?.running" class="spinner sm" aria-hidden="true"></span>
            <AppIcon v-else name="download" />
            {{ collect?.running ? "수집 중…" : "지금 수집" }}
          </button>
        </div>

        <div class="card block monitor">
          <h2 class="block-title">모니터링</h2>
          <p class="muted">
            백엔드가 Micrometer로 남긴 지표를 Prometheus가 15초마다 모으고, Grafana가 요청량·응답 시간·오류율·JVM 상태를 그립니다.
          </p>
          <ul class="links">
            <li>
              <a :href="GRAFANA_URL" target="_blank" rel="noopener noreferrer">
                <AppIcon name="activity" :size="18" />
                <span>
                  <strong>Grafana</strong>
                  <small>서비스 모니터링 대시보드</small>
                </span>
                <AppIcon name="external-link" :size="16" class="ext" />
              </a>
            </li>
            <li>
              <a :href="PROMETHEUS_URL" target="_blank" rel="noopener noreferrer">
                <AppIcon name="dashboard" :size="18" />
                <span>
                  <strong>Prometheus</strong>
                  <small>수집 대상 상태와 원본 지표</small>
                </span>
                <AppIcon name="external-link" :size="16" class="ext" />
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- 회원 -->
    <section v-show="tab === 'users'" id="panel-users" role="tabpanel" aria-labelledby="tab-users" class="panel">
      <div class="card table-card">
        <div class="table-tools">
          <label class="search">
            <AppIcon name="search" :size="18" />
            <span class="sr-only">회원 검색</span>
            <input v-model="userQuery" class="input" type="search" name="user-q" placeholder="이름 또는 이메일 검색…" autocomplete="off" />
          </label>
          <span class="count">{{ filteredUsers.length }}명</span>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">회원</th>
                <th scope="col">권한</th>
                <th scope="col" class="num">게시글</th>
                <th scope="col" class="num">댓글</th>
                <th scope="col">가입일</th>
                <th scope="col" class="act"><span class="sr-only">작업</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="u in filteredUsers" :key="u.id">
                <td>
                  <div class="who">
                    <span class="avatar" aria-hidden="true">{{ u.name.slice(0, 1) }}</span>
                    <span class="who-text">
                      <strong>{{ u.name }}</strong>
                      <small>{{ u.email }}</small>
                    </span>
                  </div>
                </td>
                <td>
                  <span class="role" :class="u.role === 'ADMIN' ? 'admin' : ''">
                    {{ u.role === "ADMIN" ? "관리자" : "회원" }}
                  </span>
                </td>
                <td class="num">{{ u.postCount }}</td>
                <td class="num">{{ u.commentCount }}</td>
                <td class="date">{{ formatDate(u.createdAt) }}</td>
                <td class="act">
                  <button
                    class="btn btn-ghost btn-sm"
                    :disabled="u.email === me?.email"
                    :title="u.email === me?.email ? '내 권한은 바꿀 수 없어요' : undefined"
                    @click="askRole(u)"
                  >
                    {{ u.role === "ADMIN" ? "권한 해제" : "관리자 지정" }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-if="users && !filteredUsers.length" class="state-row">검색 결과가 없어요.</p>
          <div v-if="!users" class="rows-skel">
            <div v-for="i in 5" :key="i" class="skeleton row-skel"></div>
          </div>
        </div>
      </div>
    </section>

    <!-- 게시글 -->
    <section v-show="tab === 'posts'" id="panel-posts" role="tabpanel" aria-labelledby="tab-posts" class="panel">
      <div class="card table-card">
        <div class="table-tools">
          <label class="search">
            <AppIcon name="search" :size="18" />
            <span class="sr-only">게시글 검색</span>
            <input v-model="postQuery" class="input" type="search" name="post-q" placeholder="제목 또는 작성자 검색…" autocomplete="off" />
          </label>
          <span class="count">{{ filteredPosts.length }}개</span>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">제목</th>
                <th scope="col">작성자</th>
                <th scope="col" class="num">댓글</th>
                <th scope="col">작성일</th>
                <th scope="col" class="act"><span class="sr-only">작업</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in filteredPosts" :key="p.id">
                <td class="title-cell">
                  <router-link :to="`/board/${p.id}`">{{ p.title }}</router-link>
                </td>
                <td>{{ p.authorName }}</td>
                <td class="num">{{ p.commentCount }}</td>
                <td class="date">{{ formatDateTime(p.createdAt) }}</td>
                <td class="act">
                  <button class="icon-btn danger" :aria-label="`'${p.title}' 삭제`" @click="askDeletePost(p)">
                    <AppIcon name="trash" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-if="posts && !filteredPosts.length" class="state-row">
            {{ posts.length ? "검색 결과가 없어요." : "아직 게시글이 없어요." }}
          </p>
          <div v-if="!posts" class="rows-skel">
            <div v-for="i in 5" :key="i" class="skeleton row-skel"></div>
          </div>
        </div>
      </div>
    </section>

    <!-- 뉴스 -->
    <section v-show="tab === 'news'" id="panel-news" role="tabpanel" aria-labelledby="tab-news" class="panel">
      <div class="card table-card">
        <div class="table-tools">
          <div class="seg" role="group" aria-label="요약 상태">
            <button
              v-for="f in NEWS_FILTERS"
              :key="f.id"
              class="seg-btn"
              :aria-pressed="newsFilter === f.id"
              @click="newsFilter = f.id"
            >
              {{ f.label }}
            </button>
          </div>
          <span class="count">{{ filteredNews.length }}건</span>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th scope="col">분야</th>
                <th scope="col">제목</th>
                <th scope="col">AI 요약</th>
                <th scope="col">발행</th>
                <th scope="col" class="act"><span class="sr-only">작업</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="n in filteredNews" :key="n.id">
                <td><span class="chip" :data-cat="n.category">{{ n.category }}</span></td>
                <td class="title-cell">
                  <a :href="n.link" target="_blank" rel="noopener noreferrer">{{ n.title }}</a>
                </td>
                <td>
                  <span class="sum" :class="{ missing: !n.summarized }">
                    {{ n.summarized ? "완료" : "없음" }}
                  </span>
                </td>
                <td class="date">{{ n.pubDate ? formatDateTime(n.pubDate) : "-" }}</td>
                <td class="act">
                  <button class="icon-btn danger" :aria-label="`'${n.title}' 삭제`" @click="askDeleteNews(n)">
                    <AppIcon name="trash" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
          <p v-if="news && !filteredNews.length" class="state-row">해당하는 뉴스가 없어요.</p>
          <div v-if="!news" class="rows-skel">
            <div v-for="i in 5" :key="i" class="skeleton row-skel"></div>
          </div>
        </div>
      </div>
    </section>

    <p class="toast" role="status" aria-live="polite">
      <transition name="fade"><span v-if="toast" class="toast-inner">{{ toast }}</span></transition>
    </p>

    <ConfirmDialog
      :open="!!confirm"
      :title="confirm?.title"
      :message="confirm?.message"
      :confirm-label="confirm?.label"
      :danger="confirm?.danger"
      @cancel="confirm = null"
      @confirm="runConfirm"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";
import AppIcon from "@/components/AppIcon.vue";
import ConfirmDialog from "@/components/admin/ConfirmDialog.vue";
import { adminApi, errorMessage, GRAFANA_URL, PROMETHEUS_URL } from "@/utils/adminApi";
import { useAuthStore } from "@/stores/auth";

const route = useRoute();
const router = useRouter();
const me = computed(() => useAuthStore().user);

const stats = ref(null);
const users = ref(null);
const posts = ref(null);
const news = ref(null);
const collect = ref(null);
const error = ref("");
const toast = ref("");
const confirm = ref(null);
const collecting = ref(false);

const tab = ref(["overview", "users", "posts", "news"].includes(route.query.tab) ? route.query.tab : "overview");
const TABS = computed(() => [
  { id: "overview", label: "개요", icon: "dashboard", count: null },
  { id: "users", label: "회원", icon: "users", count: users.value?.length },
  { id: "posts", label: "게시글", icon: "messages", count: posts.value?.length },
  { id: "news", label: "뉴스", icon: "newspaper", count: news.value?.length },
]);

function setTab(id) {
  tab.value = id;
  router.replace({ query: id === "overview" ? {} : { tab: id } });
}
function onTabKey(e) {
  const ids = TABS.value.map((t) => t.id);
  const i = ids.indexOf(tab.value);
  let next = null;
  if (e.key === "ArrowRight") next = ids[(i + 1) % ids.length];
  if (e.key === "ArrowLeft") next = ids[(i - 1 + ids.length) % ids.length];
  if (!next) return;
  e.preventDefault();
  setTab(next);
  document.getElementById(`tab-${next}`)?.focus();
}

/* ── 개요 ── */
const kpis = computed(() => {
  const t = stats.value?.totals || {};
  return [
    { label: "전체 회원", value: t.users ?? 0, sub: `관리자 ${t.admins ?? 0}명` },
    { label: "게시글", value: t.posts ?? 0, sub: `오늘 ${todayCount("posts")}개` },
    { label: "댓글", value: t.comments ?? 0, sub: `게시글당 ${perPost.value}개` },
    { label: "저장된 뉴스", value: t.news ?? 0, sub: `요약 없음 ${t.newsWithoutSummary ?? 0}건` },
  ];
});
const perPost = computed(() => {
  const t = stats.value?.totals;
  return t && t.posts ? (t.comments / t.posts).toFixed(1) : "0";
});
function todayCount(key) {
  const days = stats.value?.last7Days;
  return days?.length ? days[days.length - 1][key] : 0;
}
const weekMax = computed(() =>
  Math.max(1, ...(stats.value?.last7Days || []).flatMap((d) => [d.signups, d.posts]))
);
function barHeight(v) {
  return v ? `${Math.max(6, (v / weekMax.value) * 100)}%` : "2px";
}
const weekSummary = computed(() => {
  const d = stats.value?.last7Days || [];
  const s = d.reduce((a, x) => a + x.signups, 0);
  const p = d.reduce((a, x) => a + x.posts, 0);
  return `최근 7일 동안 가입 ${s}명, 게시글 ${p}개`;
});
function dayLabel(iso) {
  const d = new Date(iso);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return "오늘";
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
const categoryRows = computed(() => {
  const entries = Object.entries(stats.value?.newsByCategory || {});
  const max = Math.max(1, ...entries.map(([, c]) => c));
  return entries.map(([name, count]) => ({ name, count, pct: (count / max) * 100 }));
});

/* ── 목록 필터 ── */
const userQuery = ref("");
const postQuery = ref("");
const newsFilter = ref("all");
const NEWS_FILTERS = [
  { id: "all", label: "전체" },
  { id: "missing", label: "요약 없음" },
  { id: "done", label: "요약 완료" },
];
const norm = (s) => (s || "").toLowerCase();
const filteredUsers = computed(() => {
  const q = norm(userQuery.value.trim());
  return (users.value || []).filter((u) => !q || norm(u.name).includes(q) || norm(u.email).includes(q));
});
const filteredPosts = computed(() => {
  const q = norm(postQuery.value.trim());
  return (posts.value || []).filter((p) => !q || norm(p.title).includes(q) || norm(p.authorName).includes(q));
});
const filteredNews = computed(() =>
  (news.value || []).filter((n) =>
    newsFilter.value === "all" ? true : newsFilter.value === "done" ? n.summarized : !n.summarized
  )
);

/* ── 날짜 ── */
const dateFmt = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });
const dateTimeFmt = new Intl.DateTimeFormat("ko-KR", {
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const formatDate = (v) => (v ? dateFmt.format(new Date(v)) : "-");
const formatDateTime = (v) => (v ? dateTimeFmt.format(new Date(v)) : "-");

/* ── 불러오기 ── */
async function loadAll() {
  error.value = "";
  try {
    const [s, u, p, n] = await Promise.all([adminApi.stats(), adminApi.users(), adminApi.posts(), adminApi.news()]);
    stats.value = s;
    collect.value = s.collect;
    users.value = u;
    posts.value = p;
    news.value = n;
    if (s.collect?.running) pollCollect();
  } catch (e) {
    error.value = errorMessage(e);
  }
}
async function refreshStats() {
  try {
    stats.value = await adminApi.stats();
    collect.value = stats.value.collect;
  } catch {
    /* 목록 작업은 이미 끝났으니 개요 갱신 실패는 조용히 넘긴다 */
  }
}

let toastTimer = null;
function showToast(msg) {
  toast.value = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.value = ""), 2800);
}

/* ── 확인이 필요한 작업 ── */
function askRole(u) {
  const toAdmin = u.role !== "ADMIN";
  confirm.value = {
    title: toAdmin ? `${u.name}님을 관리자로 지정할까요?` : `${u.name}님의 관리자 권한을 해제할까요?`,
    message: toAdmin
      ? "관리자는 모든 회원의 게시글과 뉴스를 지울 수 있어요."
      : "다음 요청부터 관리자 화면에 들어올 수 없어요.",
    label: toAdmin ? "관리자 지정" : "권한 해제",
    danger: !toAdmin,
    run: async () => {
      const row = await adminApi.changeRole(u.id, toAdmin ? "ADMIN" : "USER");
      users.value = users.value.map((x) => (x.id === row.id ? row : x));
      showToast(toAdmin ? `${u.name}님을 관리자로 지정했어요.` : `${u.name}님의 관리자 권한을 해제했어요.`);
    },
  };
}
function askDeletePost(p) {
  confirm.value = {
    title: "게시글을 삭제할까요?",
    message: `'${p.title}' 글과 댓글 ${p.commentCount}개가 함께 삭제되고, 되돌릴 수 없어요.`,
    label: "삭제",
    danger: true,
    run: async () => {
      await adminApi.deletePost(p.id);
      posts.value = posts.value.filter((x) => x.id !== p.id);
      showToast("게시글을 삭제했어요.");
    },
  };
}
function askDeleteNews(n) {
  confirm.value = {
    title: "뉴스를 삭제할까요?",
    message: `'${n.title}' 기사가 카드뉴스 목록에서 사라져요. 다음 수집 때 RSS에 남아 있으면 다시 저장될 수 있어요.`,
    label: "삭제",
    danger: true,
    run: async () => {
      await adminApi.deleteNews(n.id);
      news.value = news.value.filter((x) => x.id !== n.id);
      showToast("뉴스를 삭제했어요.");
    },
  };
}
function askCollect() {
  confirm.value = {
    title: "뉴스를 지금 수집할까요?",
    message: "새 기사마다 AI 요약 API가 호출돼요. 몇 분 걸릴 수 있고, 끝나면 개요에 결과가 표시돼요.",
    label: "수집 시작",
    danger: false,
    run: async () => {
      collecting.value = true;
      try {
        collect.value = await adminApi.collectNews();
        showToast("수집을 시작했어요.");
        pollCollect();
      } finally {
        collecting.value = false;
      }
    },
  };
}
async function runConfirm() {
  const c = confirm.value;
  confirm.value = null;
  try {
    await c.run();
    refreshStats();
  } catch (e) {
    showToast(e?.response?.status === 409 ? "이미 수집이 진행 중이에요." : errorMessage(e));
  }
}

let pollTimer = null;
function pollCollect() {
  clearTimeout(pollTimer);
  pollTimer = setTimeout(async () => {
    try {
      collect.value = await adminApi.collectStatus();
    } catch {
      return;
    }
    if (collect.value.running) pollCollect();
    else {
      showToast(`수집이 끝났어요. 새 뉴스 ${collect.value.lastSavedCount}건`);
      news.value = await adminApi.news().catch(() => news.value);
      refreshStats();
    }
  }, 5000);
}

watch(
  () => route.query.tab,
  (t) => {
    tab.value = ["users", "posts", "news"].includes(t) ? t : "overview";
  }
);

onMounted(loadAll);
onBeforeUnmount(() => {
  clearTimeout(pollTimer);
  clearTimeout(toastTimer);
});
</script>

<style scoped>
.admin {
  padding-top: 40px;
  padding-bottom: 80px;
}

.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 28px;
}
.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 700;
  color: var(--accent);
}
.page-title {
  margin: 0;
  font-size: 32px;
  font-weight: 800;
  letter-spacing: -0.03em;
}
.page-desc {
  margin: 8px 0 0;
  color: var(--text-2);
}

/* tabs */
.tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 24px;
  overflow-x: auto;
}
.tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 46px;
  padding: 0 16px;
  border: none;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  background: none;
  color: var(--text-3);
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  transition: color 0.15s var(--ease), border-color 0.15s var(--ease);
}
.tab:hover {
  color: var(--text);
}
.tab[aria-selected="true"] {
  color: var(--ink);
  border-bottom-color: var(--ink);
}
.tab-count {
  min-width: 22px;
  padding: 1px 7px;
  border-radius: 999px;
  background: var(--surface-2);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--text-2);
}
.tab[aria-selected="true"] .tab-count {
  background: var(--ink);
  color: #fff;
}

.banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  margin: 0 0 20px;
  border-radius: var(--radius);
  background: var(--danger-soft);
  color: var(--danger);
  font-weight: 600;
}
.banner .btn {
  margin-left: auto;
}
.btn-sm {
  min-height: 36px;
  padding: 0 12px;
  font-size: 14px;
}

/* KPI */
.kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
  margin-bottom: 16px;
}
.kpi {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 20px 22px;
}
.kpi-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-3);
}
.kpi-value {
  font-size: 32px;
  font-weight: 800;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
  min-height: 40px;
}
.skeleton-text {
  width: 64px;
  border-radius: 6px;
  background: var(--surface-2);
}
.kpi-sub {
  min-height: 20px;
  font-size: 13px;
  color: var(--text-2);
}

/* overview */
.overview-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 16px;
}
.block {
  padding: 22px 24px;
}
.block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.block-title {
  margin: 0 0 14px;
  font-size: 17px;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.block-head .block-title {
  margin-bottom: 0;
}
.muted {
  margin: 0 0 16px;
  color: var(--text-2);
  font-size: 14px;
  line-height: 1.6;
  word-break: keep-all;
}
.legend {
  display: flex;
  gap: 14px;
  font-size: 13px;
  color: var(--text-2);
}
.legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.dot {
  width: 10px;
  height: 10px;
  border-radius: 3px;
}
.dot.signup,
.bar.signup {
  background: var(--ink);
}
.dot.post,
.bar.post {
  background: var(--accent);
}
.bars {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 12px;
  height: 200px;
  margin-top: 18px;
}
.bar-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.bar-pair {
  flex: 1;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 4px;
  border-bottom: 1px solid var(--line);
}
.bar {
  position: relative;
  width: min(18px, 40%);
  border-radius: 4px 4px 0 0;
  transition: height 0.4s var(--ease);
}
.bar-val {
  position: absolute;
  bottom: calc(100% + 4px);
  left: 50%;
  transform: translateX(-50%);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--text-2);
}
.bar-label {
  text-align: center;
  font-size: 12px;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
}
.chart-skel {
  height: 200px;
  margin-top: 18px;
}

.cat-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.cat-row {
  display: grid;
  grid-template-columns: 64px 1fr 32px;
  align-items: center;
  gap: 12px;
}
.cat-track {
  height: 10px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: hidden;
}
.cat-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--text-3);
}
.cat-fill[data-cat="정치"] { background: var(--cat-정치); }
.cat-fill[data-cat="경제"] { background: var(--cat-경제); }
.cat-fill[data-cat="마켓"] { background: var(--cat-마켓); }
.cat-fill[data-cat="산업"] { background: var(--cat-산업); }
.cat-fill[data-cat="세계"] { background: var(--cat-세계); }
.cat-num {
  text-align: right;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.collect-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 28px;
  margin: 0 0 18px;
}
.collect-meta dt {
  font-size: 12px;
  color: var(--text-3);
  font-weight: 600;
}
.collect-meta dd {
  margin: 2px 0 0;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.status::before {
  content: "";
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--text-3);
}
.status.running {
  color: var(--accent);
}
.status.running::before {
  background: var(--accent);
  animation: pulse 1.2s ease-in-out infinite;
}
@keyframes pulse {
  50% {
    opacity: 0.3;
  }
}
.spinner.sm {
  width: 16px;
  height: 16px;
  border-width: 2px;
  border-color: rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
}

.links {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.links a {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding: 0 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  color: var(--text);
  text-decoration: none;
  transition: border-color 0.15s var(--ease), background-color 0.15s var(--ease);
}
.links a:hover {
  border-color: var(--line-strong);
  background: var(--surface-2);
}
.links a > span {
  display: flex;
  flex-direction: column;
}
.links small {
  font-size: 13px;
  color: var(--text-3);
}
.links .ext {
  margin-left: auto;
  color: var(--text-3);
}

/* tables */
.table-card {
  overflow: hidden;
}
.table-tools {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--line);
}
.search {
  position: relative;
  flex: 0 1 340px;
  color: var(--text-3);
}
.search svg {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
}
.search .input {
  min-height: 40px;
  padding-left: 38px;
  font-size: 15px;
}
.count {
  font-size: 14px;
  color: var(--text-3);
  font-variant-numeric: tabular-nums;
}
.table-wrap {
  overflow-x: auto;
}
.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 15px;
}
.table th {
  padding: 12px 20px;
  text-align: left;
  font-size: 13px;
  font-weight: 700;
  color: var(--text-3);
  background: var(--surface-2);
  white-space: nowrap;
}
.table td {
  padding: 12px 20px;
  border-top: 1px solid var(--line);
  vertical-align: middle;
}
.table tbody tr:hover {
  background: #fafbfc;
}
.num {
  text-align: right !important;
  font-variant-numeric: tabular-nums;
}
.date {
  color: var(--text-2);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.act {
  width: 1%;
  text-align: right !important;
  white-space: nowrap;
}
.title-cell {
  max-width: 460px;
}
.title-cell a {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text);
  font-weight: 600;
  text-decoration: none;
}
.title-cell a:hover {
  color: var(--accent);
  text-decoration: underline;
}
.who {
  display: flex;
  align-items: center;
  gap: 12px;
}
.avatar {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--surface-2);
  color: var(--ink);
  font-weight: 700;
  flex-shrink: 0;
}
.who-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.who-text small {
  font-size: 13px;
  color: var(--text-3);
}
.role {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--surface-2);
  color: var(--text-2);
  font-size: 12px;
  font-weight: 700;
}
.role.admin {
  background: var(--ink);
  color: #fff;
}
.sum {
  font-size: 13px;
  font-weight: 700;
  color: #0f8a5f;
}
.sum.missing {
  color: var(--warn-text);
}
.icon-btn.danger:hover {
  background: var(--danger-soft);
  color: var(--danger);
}
.state-row {
  margin: 0;
  padding: 40px 20px;
  text-align: center;
  color: var(--text-3);
}
.rows-skel {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 20px;
}
.row-skel {
  height: 40px;
}

.seg {
  display: inline-flex;
  padding: 3px;
  border-radius: 10px;
  background: var(--surface-2);
}
.seg-btn {
  min-height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: 8px;
  background: none;
  color: var(--text-2);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}
.seg-btn[aria-pressed="true"] {
  background: var(--surface);
  color: var(--ink);
  box-shadow: var(--shadow-sm);
}

.toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  margin: 0;
  z-index: 900;
  pointer-events: none;
}
.toast-inner {
  display: inline-block;
  padding: 12px 18px;
  border-radius: 999px;
  background: var(--ink);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  box-shadow: var(--shadow);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

@media (max-width: 960px) {
  .kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .overview-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 640px) {
  .page-head {
    flex-direction: column;
    align-items: flex-start;
  }
  .page-title {
    font-size: 26px;
  }
  .kpi-value {
    font-size: 26px;
  }
  .table-tools {
    flex-wrap: wrap;
  }
  .search {
    flex-basis: 100%;
  }
}
</style>
