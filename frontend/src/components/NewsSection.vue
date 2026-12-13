<template>
  <section class="news container" aria-labelledby="news-heading">
    <div class="toolbar">
      <div class="tabs" role="group" aria-label="뉴스 카테고리">
        <button
          v-for="category in categories"
          :key="category"
          type="button"
          :aria-pressed="selectedCategory === category"
          :class="['tab', { active: selectedCategory === category }]"
          @click="selectCategory(category)"
        >
          {{ category }}
          <span class="tab-count num">{{ countFor(category) }}</span>
        </button>
      </div>
      <label class="search">
        <span class="sr-only">전체 뉴스 검색</span>
        <AppIcon name="search" :size="18" class="search-icon" />
        <input
          v-model="searchQuery"
          type="search"
          name="q"
          autocomplete="off"
          class="input search-input"
          placeholder="제목, 요약, 종목으로 검색…"
        />
      </label>
    </div>

    <div class="list-head">
      <h2 id="news-heading" class="list-title">
        {{ searchQuery ? `‘${searchQuery}’ 검색 결과` : `${selectedCategory} 뉴스` }}
      </h2>
      <span v-if="!loading && !error" class="list-count num">
        {{ total.toLocaleString("ko-KR") }}건
      </span>
    </div>

    <!-- 로딩: 레이아웃이 흔들리지 않도록 스켈레톤 카드 -->
    <div v-if="loading" class="grid" aria-busy="true" aria-label="뉴스 불러오는 중">
      <div v-for="n in 8" :key="n" class="news-card card skeleton-card">
        <div class="skeleton" style="width: 64px; height: 20px"></div>
        <div class="skeleton" style="width: 100%; height: 18px; margin-top: 16px"></div>
        <div class="skeleton" style="width: 80%; height: 18px; margin-top: 8px"></div>
        <div class="skeleton" style="width: 100%; height: 14px; margin-top: 20px"></div>
        <div class="skeleton" style="width: 60%; height: 14px; margin-top: 8px"></div>
      </div>
    </div>

    <div v-else-if="error" class="card state" role="alert">
      <AppIcon name="alert-triangle" />
      <p class="state-title">뉴스를 불러오지 못했어요</p>
      <p>{{ error }}</p>
      <button class="btn btn-ghost" @click="loadFirstPage">
        <AppIcon name="refresh" />
        다시 시도
      </button>
    </div>

    <div v-else-if="items.length === 0" class="card state">
      <AppIcon name="inbox" />
      <p class="state-title">
        {{ searchQuery ? "검색 결과가 없어요" : "아직 수집된 뉴스가 없어요" }}
      </p>
      <p v-if="searchQuery">다른 키워드로 검색하거나 카테고리를 바꿔보세요.</p>
      <button v-if="searchQuery" class="btn btn-ghost" @click="searchQuery = ''">
        검색어 지우기
      </button>
    </div>

    <ul v-else class="grid">
      <li
        v-for="(post, i) in items"
        :key="post.id"
        :class="{ lead: i === 0 && !searchQuery }"
      >
        <article class="news-card card">
          <div class="meta">
            <span class="chip" :data-cat="post.category">{{ post.category }}</span>
            <span class="time num">
              <AppIcon name="clock" :size="13" />
              {{ timeAgo(post.pubDate) }}
            </span>
          </div>
          <h3 class="headline">
            <button type="button" class="card-link" @click="openDetail(post)">
              {{ post.title }}
            </button>
          </h3>
          <p v-if="summaryPreview(post)" class="preview">
            <AppIcon name="sparkles" :size="14" class="ai-mark" />
            {{ summaryPreview(post) }}
          </p>
          <div class="foot">
            <span class="source">{{ post.source || "연합뉴스" }}</span>
            <span class="more" aria-hidden="true">
              AI 요약 보기
              <AppIcon name="arrow-right" :size="15" />
            </span>
          </div>
        </article>
      </li>
    </ul>

    <div v-if="!loading && !error && hasNext" class="more-wrap">
      <button class="btn btn-ghost more-btn" :disabled="loadingMore" @click="loadMore">
        <span v-if="loadingMore" class="spinner sm" aria-hidden="true"></span>
        {{ loadingMore ? "불러오는 중…" : `뉴스 더 보기 (${items.length.toLocaleString("ko-KR")} / ${total.toLocaleString("ko-KR")})` }}
      </button>
    </div>

    <NewsDetailModal :post="selectedPost" @close="selectedPost = null" />
  </section>
</template>

<script setup>
import { ref, onMounted, watch, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";
import axios from "axios";
import AppIcon from "./AppIcon.vue";
import NewsDetailModal from "./NewsDetailModal.vue";
import { summaryPreview, timeAgo } from "@/utils/news";

const API_BASE_URL = `${import.meta.env.VITE_API_BASE_URL || "/api"}/news`;
const PAGE_SIZE = 24;
const categories = ["전체", "정치", "경제", "마켓", "산업", "세계"];

const route = useRoute();
const router = useRouter();

// 카테고리·검색어를 URL에 남겨 새로고침·공유해도 같은 화면이 보이게 한다
const selectedCategory = ref(
  categories.includes(route.query.cat) ? route.query.cat : "전체"
);
const searchQuery = ref(typeof route.query.q === "string" ? route.query.q : "");

// 서버가 최신순으로 한 페이지씩 내려준다(전체 기사를 한 번에 받지 않는다)
const items = ref([]);
const total = ref(0);
const page = ref(0);
const hasNext = ref(false);
const counts = ref({});
const loading = ref(false);
const loadingMore = ref(false);
const error = ref(null);
const selectedPost = ref(null);
let requestSeq = 0;

function params(pageNo) {
  const p = { page: pageNo, size: PAGE_SIZE };
  if (selectedCategory.value !== "전체") p.category = selectedCategory.value;
  if (searchQuery.value.trim()) p.q = searchQuery.value.trim();
  return p;
}

async function fetchPage(pageNo) {
  const seq = ++requestSeq;
  const { data } = await axios.get(API_BASE_URL, { params: params(pageNo) });
  if (seq !== requestSeq) return; // 늦게 도착한 이전 검색 결과는 버린다
  items.value = pageNo === 0 ? data.items : [...items.value, ...data.items];
  total.value = data.total;
  page.value = data.page;
  hasNext.value = data.hasNext;
}

async function loadFirstPage() {
  loading.value = true;
  error.value = null;
  try {
    await fetchPage(0);
  } catch (err) {
    error.value = "서버 상태를 확인한 뒤 다시 시도해주세요.";
  } finally {
    loading.value = false;
  }
}

async function loadMore() {
  loadingMore.value = true;
  try {
    await fetchPage(page.value + 1);
  } catch (err) {
    error.value = "서버 상태를 확인한 뒤 다시 시도해주세요.";
  } finally {
    loadingMore.value = false;
  }
}

async function loadCounts() {
  try {
    counts.value = (await axios.get(`${API_BASE_URL}/counts`)).data;
  } catch (e) {
    counts.value = {};
  }
}

function countFor(category) {
  return (counts.value[category] ?? 0).toLocaleString("ko-KR");
}

let skipSearchReload = false;
function selectCategory(category) {
  if (searchQuery.value) skipSearchReload = true; // 분류 변경으로 한 번만 다시 불러온다
  selectedCategory.value = category;
  searchQuery.value = "";
}

function openDetail(post) {
  selectedPost.value = post;
}

let searchTimer = null;
watch(selectedCategory, loadFirstPage);
watch(searchQuery, () => {
  clearTimeout(searchTimer);
  if (skipSearchReload) {
    skipSearchReload = false;
    return;
  }
  searchTimer = setTimeout(loadFirstPage, 300); // 타이핑 중에는 요청을 모아서 보낸다
});

watch([selectedCategory, searchQuery], ([cat, q]) => {
  const query = {};
  if (cat !== "전체") query.cat = cat;
  if (q.trim()) query.q = q.trim();
  router.replace({ query });
});

onMounted(() => {
  loadFirstPage();
  loadCounts();
});
onBeforeUnmount(() => clearTimeout(searchTimer));
</script>

<style scoped>
.news {
  padding-top: 28px;
}

/* ── Toolbar ── */
.toolbar {
  position: sticky;
  top: 64px;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 0;
  background: var(--paper);
}

.tabs {
  display: flex;
  gap: 4px;
  padding: 4px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow-x: auto;
  scrollbar-width: none;
}

.tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 14px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--text-2);
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s var(--ease), color 0.15s var(--ease);
}

.tab:hover {
  background: var(--surface-2);
  color: var(--text);
}

.tab.active {
  background: var(--ink);
  color: #fff;
}

.tab-count {
  font-size: 12px;
  font-weight: 600;
  opacity: 0.6;
}

.search {
  position: relative;
  flex: 0 1 340px;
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
  min-height: 46px;
}

/* ── List ── */
.list-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin: 20px 0 16px;
}

.list-title {
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink);
}

.list-count {
  font-size: 15px;
  color: var(--text-3);
  font-weight: 600;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(272px, 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.grid > li {
  display: flex;
}

.news-card {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 220px;
  padding: 20px;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.15s var(--ease), box-shadow 0.2s var(--ease),
    transform 0.2s var(--ease);
}

.news-card:hover {
  border-color: var(--line-strong);
  box-shadow: var(--shadow);
  transform: translateY(-2px);
}

/* 제목 버튼이 카드 전체를 덮어 어디를 눌러도 열린다 */
.card-link {
  all: unset;
  cursor: pointer;
}

.card-link::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: var(--radius-lg);
}

.card-link:focus-visible::after {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.news-card:focus-within {
  border-color: var(--line-strong);
}

.news-card:hover .headline {
  color: var(--accent);
}

.meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.time {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--text-3);
}

.headline {
  margin-top: 14px;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.45;
  letter-spacing: -0.01em;
  color: var(--text);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.15s var(--ease);
}

.preview {
  margin-top: 10px;
  font-size: 14px;
  line-height: 1.6;
  color: var(--text-2);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ai-mark {
  display: inline;
  vertical-align: -2px;
  color: var(--accent);
  margin-right: 2px;
}

.foot {
  margin-top: auto;
  padding-top: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 13px;
}

.source {
  color: var(--text-3);
  font-weight: 600;
}

.more {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 700;
  color: var(--accent);
}

/* 대표 기사: 두 칸 차지 */
.lead {
  grid-column: span 2;
}

.lead .news-card {
  background: var(--ink);
  border-color: var(--ink);
  padding: 28px;
}

.lead .headline {
  font-size: 24px;
  line-height: 1.35;
  color: #fff;
  -webkit-line-clamp: 2;
}

.lead .news-card:hover .headline {
  color: #fff;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.lead .preview {
  font-size: 15px;
  color: #c7d0df;
}

.lead .ai-mark,
.lead .more {
  color: #8fb0ff;
}

.lead .time,
.lead .source {
  color: #9aa7bd;
}

.lead .chip {
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
}

.skeleton-card {
  cursor: default;
}

@media (max-width: 720px) {
  .toolbar {
    flex-direction: column;
    align-items: stretch;
    top: 64px;
  }
  .search {
    flex-basis: auto;
  }
  .lead {
    grid-column: auto;
  }
  .lead .headline {
    font-size: 20px;
  }
}

.more-wrap {
  display: flex;
  justify-content: center;
  margin-top: 32px;
}

.more-btn {
  min-width: 260px;
}

.spinner.sm {
  width: 16px;
  height: 16px;
  border-width: 2px;
}
</style>
