<template>
  <div class="container page">
    <div class="page-head">
      <div>
        <h1 class="page-title">투자 자유게시판</h1>
        <p class="page-sub">오늘 뉴스에 대한 생각, 투자 아이디어를 자유롭게 나눠보세요.</p>
      </div>
      <router-link to="/board/write" class="btn btn-primary">
        <AppIcon name="pencil" />
        글쓰기
      </router-link>
    </div>

    <div class="layout">
      <section class="card board" aria-labelledby="board-list-title">
        <h2 id="board-list-title" class="sr-only">게시글 목록</h2>

        <div class="board-toolbar">
          <label class="search">
            <span class="sr-only">게시글 검색</span>
            <AppIcon name="search" :size="18" class="search-icon" />
            <input
              v-model="query"
              type="search"
              name="q"
              autocomplete="off"
              class="input search-input"
              placeholder="제목, 내용, 작성자 검색…"
            />
          </label>
          <div class="sort" role="group" aria-label="정렬">
            <button
              v-for="opt in sortOptions"
              :key="opt.value"
              type="button"
              :aria-pressed="sort === opt.value"
              :class="['sort-btn', { active: sort === opt.value }]"
              @click="sort = opt.value"
            >
              {{ opt.label }}
            </button>
          </div>
        </div>

        <p v-if="!loading && (total || appliedQuery)" class="count num" aria-live="polite">
          {{ appliedQuery ? `검색 결과 ${total.toLocaleString("ko-KR")}건` : `전체 ${total.toLocaleString("ko-KR")}건` }}
        </p>

        <div v-if="loading" class="rows" aria-busy="true" aria-label="게시글 불러오는 중">
          <div v-for="n in 5" :key="n" class="row-skeleton">
            <div class="skeleton" style="width: 40px; height: 40px; border-radius: 50%"></div>
            <div style="flex: 1">
              <div class="skeleton" style="width: 60%; height: 16px"></div>
              <div class="skeleton" style="width: 35%; height: 12px; margin-top: 8px"></div>
            </div>
          </div>
        </div>

        <div v-else-if="loadError" class="state" role="alert">
          <AppIcon name="alert-triangle" />
          <p class="state-title">게시글을 불러오지 못했어요</p>
          <p>잠시 후 다시 시도해주세요.</p>
          <button class="btn btn-ghost" @click="loadPosts">
            <AppIcon name="refresh" />
            다시 시도
          </button>
        </div>

        <div v-else-if="posts.length === 0 && !appliedQuery" class="state">
          <AppIcon name="inbox" />
          <p class="state-title">아직 등록된 글이 없어요</p>
          <p>첫 번째 글을 남겨보세요.</p>
          <router-link to="/board/write" class="btn btn-ghost">글쓰기</router-link>
        </div>

        <div v-else-if="posts.length === 0" class="state">
          <AppIcon name="search" />
          <p class="state-title">‘{{ query.trim() }}’에 맞는 글이 없어요</p>
          <button class="btn btn-ghost" @click="query = ''">검색어 지우기</button>
        </div>

        <ul v-else class="post-list">
          <li v-for="post in posts" :key="post.id">
            <router-link :to="`/board/${post.id}`" class="post-row">
              <span class="avatar" aria-hidden="true">
                {{ (post.author?.name || "?").slice(0, 1) }}
              </span>
              <span class="post-main">
                <span class="post-title">
                  <span v-if="isNew(post.createdAt)" class="new-badge">N</span>
                  {{ post.title }}
                </span>
                <span v-if="post.preview" class="post-preview">{{ oneLine(post.preview) }}</span>
                <span class="post-meta">
                  <span class="author">{{ post.author?.name || "알 수 없음" }}</span>
                  <span aria-hidden="true">·</span>
                  <time class="num" :datetime="post.createdAt">{{ timeAgo(post.createdAt) }}</time>
                  <template v-if="post.commentCount">
                    <span aria-hidden="true">·</span>
                    <span class="num">댓글 {{ post.commentCount }}</span>
                  </template>
                </span>
              </span>
              <AppIcon name="arrow-right" :size="18" class="chev" />
            </router-link>
          </li>
        </ul>

        <nav v-if="pageCount > 1" class="pager" aria-label="페이지">
          <button
            type="button"
            class="icon-btn"
            :disabled="page === 1"
            aria-label="이전 페이지"
            @click="page--"
          >
            <AppIcon name="arrow-left" :size="18" />
          </button>
          <template v-for="n in pageWindow" :key="n">
            <span v-if="typeof n === 'string'" class="page-gap" aria-hidden="true">…</span>
            <button
              v-else
              type="button"
              :class="['page-btn', 'num', { active: n === page }]"
              :aria-current="n === page ? 'page' : undefined"
              @click="page = n"
            >
              {{ n }}
            </button>
          </template>
          <button
            type="button"
            class="icon-btn"
            :disabled="page === pageCount"
            aria-label="다음 페이지"
            @click="page++"
          >
            <AppIcon name="arrow-right" :size="18" />
          </button>
        </nav>
      </section>

      <aside class="side">
        <section class="card side-card" aria-labelledby="headline-title">
          <h2 id="headline-title" class="side-title">
            <AppIcon name="newspaper" :size="18" />
            오늘의 헤드라인
          </h2>
          <ol v-if="headlines.length" class="headlines">
            <li v-for="(n, i) in headlines" :key="n.id">
              <button type="button" class="headline-btn" @click="selectedNews = n">
                <span class="rank num">{{ i + 1 }}</span>
                <span class="headline-text">{{ n.title }}</span>
              </button>
            </li>
          </ol>
          <p v-else class="side-empty">수집된 뉴스가 아직 없어요.</p>
          <router-link to="/" class="side-more">
            뉴스 전체 보기
            <AppIcon name="arrow-right" :size="15" />
          </router-link>
        </section>

        <section class="card side-card guide" aria-labelledby="guide-title">
          <h2 id="guide-title" class="side-title">
            <AppIcon name="info" :size="18" />
            이용 안내
          </h2>
          <ul class="guide-list">
            <li>특정 종목 매수·매도 권유, 리딩방 홍보 글은 삭제될 수 있어요.</li>
            <li>내가 쓴 글과 댓글만 삭제할 수 있어요.</li>
            <li>투자 판단의 책임은 본인에게 있어요.</li>
          </ul>
        </section>
      </aside>
    </div>

    <NewsDetailModal :post="selectedNews" @close="selectedNews = null" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import axios from "axios";
import AppIcon from "@/components/AppIcon.vue";
import NewsDetailModal from "@/components/NewsDetailModal.vue";
import { timeAgo } from "@/utils/news";

const PAGE_SIZE = 10;
const sortOptions = [
  { value: "new", label: "최신순" },
  { value: "old", label: "오래된순" },
];

const route = useRoute();
const router = useRouter();

const posts = ref([]);
const total = ref(0);
const pageCount = ref(1);
const loading = ref(true);
const loadError = ref(false);
const headlines = ref([]);
const selectedNews = ref(null);

// 검색어·정렬·페이지를 URL에 남긴다
const query = ref(typeof route.query.q === "string" ? route.query.q : "");
const appliedQuery = ref(query.value.trim());
const sort = ref(route.query.sort === "old" ? "old" : "new");
const page = ref(Math.max(1, parseInt(route.query.page, 10) || 1));

// 페이지 번호는 처음·끝과 현재 주변만 보여준다 (1 … 4 5 6 … 200)
const pageWindow = computed(() => {
  const n = pageCount.value;
  const cur = page.value;
  const set = new Set([1, n, cur - 2, cur - 1, cur, cur + 1, cur + 2].filter((x) => x >= 1 && x <= n));
  const nums = [...set].sort((a, b) => a - b);
  const out = [];
  nums.forEach((x, i) => {
    if (i && x - nums[i - 1] > 1) out.push(`gap-${x}`);
    out.push(x);
  });
  return out;
});

let searchTimer = null;
watch(query, (q) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    appliedQuery.value = q.trim();
  }, 300);
});

watch([appliedQuery, sort], () => {
  if (page.value !== 1) page.value = 1;
  else loadPosts();
});
watch(page, loadPosts);

watch([appliedQuery, sort, page], ([q, s, p]) => {
  const next = {};
  if (q) next.q = q;
  if (s !== "new") next.sort = s;
  if (p > 1) next.page = String(p);
  router.replace({ query: next });
});

function isNew(dateStr) {
  return dateStr && Date.now() - new Date(dateStr).getTime() < 24 * 3600 * 1000;
}

function oneLine(text) {
  return text.replace(/\s+/g, " ").trim();
}

let requestSeq = 0;
async function loadPosts() {
  const seq = ++requestSeq;
  loading.value = true;
  loadError.value = false;
  try {
    const { data } = await axios.get(`${import.meta.env.VITE_API_BASE_URL || "/api"}/posts`, {
      params: { page: page.value - 1, size: PAGE_SIZE, sort: sort.value, ...(appliedQuery.value ? { q: appliedQuery.value } : {}) },
    });
    if (seq !== requestSeq) return;
    posts.value = data.items;
    total.value = data.total;
    pageCount.value = Math.max(1, data.totalPages);
    if (page.value > pageCount.value) page.value = pageCount.value;
  } catch (error) {
    if (seq === requestSeq) loadError.value = true;
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
}

async function loadHeadlines() {
  try {
    const res = await axios.get(`${import.meta.env.VITE_API_BASE_URL || "/api"}/news`, {
      params: { size: 5 },
    });
    headlines.value = res.data.items;
  } catch (e) {
    headlines.value = [];
  }
}

onBeforeUnmount(() => clearTimeout(searchTimer));

onMounted(() => {
  loadPosts();
  loadHeadlines();
});
</script>

<style scoped>
.page {
  padding-top: 40px;
}

.page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.page-title {
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink);
}

.page-sub {
  margin-top: 4px;
  color: var(--text-3);
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 20px;
  align-items: start;
}

/* ── List ── */
.board {
  overflow: hidden;
}

.board-toolbar {
  display: flex;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--line);
}

.search {
  position: relative;
  flex: 1;
}

.search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-3);
  pointer-events: none;
}

.search-input {
  padding-left: 40px;
}

.sort {
  display: flex;
  padding: 4px;
  border-radius: 10px;
  background: var(--surface-2);
}

.sort-btn {
  min-height: 38px;
  padding: 0 12px;
  border: none;
  border-radius: 8px;
  background: transparent;
  font-size: 14px;
  font-weight: 700;
  color: var(--text-3);
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s var(--ease), color 0.15s var(--ease);
}

.sort-btn:hover {
  color: var(--text);
}

.sort-btn.active {
  background: var(--surface);
  color: var(--ink);
  box-shadow: var(--shadow-sm);
}

.count {
  padding: 12px 20px 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-3);
}

.row-skeleton {
  display: flex;
  gap: 14px;
  padding: 16px 20px;
}

.post-list {
  margin: 0;
  padding: 4px 0;
  list-style: none;
}

.post-list li + li {
  border-top: 1px solid var(--line);
}

.post-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 20px;
  color: inherit;
  text-decoration: none;
  transition: background-color 0.15s var(--ease);
}

.post-row:hover {
  background: var(--surface-2);
}

.post-row:hover .post-title {
  color: var(--accent);
}

.post-row:hover .chev {
  color: var(--ink);
  transform: translateX(2px);
}

.avatar {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--surface-2);
  color: var(--ink);
  font-weight: 700;
}

.post-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.post-title {
  font-size: 16px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color 0.15s var(--ease);
}

.new-badge {
  display: inline-grid;
  place-items: center;
  width: 18px;
  height: 18px;
  margin-right: 4px;
  border-radius: 5px;
  background: var(--up);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  vertical-align: 2px;
}

.post-preview {
  font-size: 14px;
  color: var(--text-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.post-meta {
  display: flex;
  gap: 6px;
  margin-top: 2px;
  font-size: 13px;
  color: var(--text-3);
}

.author {
  font-weight: 600;
  color: var(--text-2);
}

.chev {
  color: #b3bccb;
  flex-shrink: 0;
  transition: color 0.15s var(--ease), transform 0.15s var(--ease);
}

.pager {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 4px;
  padding: 16px;
  border-top: 1px solid var(--line);
}

.pager .icon-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.page-btn {
  min-width: 40px;
  height: 40px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  font-weight: 700;
  color: var(--text-2);
  cursor: pointer;
}

.page-btn:hover {
  background: var(--surface-2);
}

.page-btn.active {
  background: var(--ink);
  color: #fff;
}

/* ── Sidebar ── */
.side {
  position: sticky;
  top: 84px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.side-card {
  padding: 20px;
}

.side-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 16px;
  font-weight: 800;
  color: var(--ink);
}

.headlines {
  margin: 0;
  padding: 0;
  list-style: none;
}

.headline-btn {
  display: flex;
  gap: 12px;
  width: calc(100% + 16px);
  min-height: 44px;
  padding: 10px 8px;
  margin: 0 -8px;
  align-items: flex-start;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.15s var(--ease);
}

.headline-btn:hover {
  background: var(--surface-2);
}

.headline-btn:hover .headline-text {
  color: var(--accent);
}

.rank {
  flex-shrink: 0;
  width: 18px;
  font-weight: 800;
  color: var(--accent);
}

.headline-text {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--text);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.15s var(--ease);
}

.side-empty {
  font-size: 14px;
  color: var(--text-3);
}

.side-more {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 40px;
  margin-top: 8px;
  font-size: 14px;
  font-weight: 700;
  text-decoration: none;
}

.guide {
  background: var(--paper);
  box-shadow: none;
}

.guide-list {
  margin: 0;
  padding-left: 18px;
  font-size: 14px;
  color: var(--text-2);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

@media (max-width: 960px) {
  .layout {
    grid-template-columns: 1fr;
  }
  .side {
    position: static;
  }
}

@media (max-width: 640px) {
  .page {
    padding-top: 24px;
  }
  .page-head {
    flex-direction: column;
    align-items: stretch;
  }
  .board-toolbar {
    flex-direction: column;
    padding: 12px 16px;
  }
  .post-row {
    padding: 14px 16px;
  }
}

.page-gap {
  display: inline-grid;
  place-items: center;
  width: 28px;
  color: var(--text-3);
}
</style>
