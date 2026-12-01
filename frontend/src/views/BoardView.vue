<template>
  <div class="board-container">
    <button class="home-btn" @click="goHome" aria-label="홈으로">
      <svg
        class="home-icon"
        width="26"
        height="26"
        viewBox="0 0 16 16"
        fill="none"
        stroke="#667eea"
        stroke-width="1.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path
          d="M8.707 1.5a1 1 0 0 0-1.414 0L.646 8.146a.5.5 0 0 0 .708.708L2 8.207V13.5A1.5 1.5 0 0 0 3.5 15h9a1.5 1.5 0 0 0 1.5-1.5V8.207l.646.647a.5.5 0 0 0 .708-.708L13 5.793V2.5a.5.5 0 0 0-.5-.5h-1a.5.5 0 0 0-.5.5v1.293zM13 7.207V13.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5V7.207l5-5z"
        />
      </svg>
    </button>
    <div class="board-header">
      <h2 class="board-title">투자 자유게시판</h2>
    </div>
    <ul class="post-list">
      <li v-for="post in posts" :key="post.id" class="post-item">
        <div class="post-info" @click="goDetail(post.id)">
          <span class="post-title">{{ post.title }}</span>
          <span class="post-meta">
            {{ post.author?.name || "알 수 없음" }} ·
            {{ formatDateTime(post.createdAt) }}
          </span>
        </div>
      </li>
    </ul>
    <div v-if="posts.length === 0" class="empty-message">
      등록된 글이 없습니다.
    </div>

    <button class="fab-write-btn" @click="goWrite" aria-label="글쓰기">
      <svg
        class="fab-pencil"
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path
          d="M16.862 3.487a2.5 2.5 0 1 1 3.536 3.536L7.5 19.92 3 21l1.08-4.5 12.782-13.013z"
        />
      </svg>
    </button>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";

const posts = ref([]);
const router = useRouter();

function goHome() {
  router.push("/");
}
function goWrite() {
  router.push("/board/write");
}
function goDetail(id) {
  router.push(`/board/${id}`);
}
function formatDateTime(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString() + " " + d.toLocaleTimeString();
}

async function loadPosts() {
  try {
    const res = await fetch("/api/posts");
    posts.value = await res.json();
  } catch (error) {
    posts.value = [];
  }
}
onMounted(() => {
  loadPosts();
});
</script>

<style scoped>
.board-container {
  position: relative;
  max-width: 700px;
  margin: 40px auto;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.07);
  padding: 32px;
  min-height: 500px;
}
.home-btn {
  position: absolute;
  top: 18px;
  left: 18px;
  background: none;
  border: none;
  padding: 0;
  margin: 0;
  cursor: pointer;
  z-index: 10;
  outline: none;
  box-shadow: none;
}
.home-btn:hover .home-icon {
  stroke: #4c51bf;
  filter: drop-shadow(0 2px 8px #a5b4fc33);
}
.home-icon {
  display: block;
  width: 26px;
  height: 26px;
  transition: stroke 0.15s, filter 0.15s;
}
.board-header {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-bottom: 24px;
  min-height: 34px;
}
.board-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  color: #333;
  letter-spacing: -1px;
}
.fab-write-btn {
  position: fixed;
  right: 36px;
  bottom: 36px;
  width: 60px;
  height: 60px;
  background: linear-gradient(135deg, #667eea 0%, #5a67d8 100%);
  border: none;
  border-radius: 50%;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 100;
  transition: background 0.18s, box-shadow 0.18s, transform 0.13s;
}
.fab-write-btn:hover {
  background: linear-gradient(135deg, #5a67d8 0%, #667eea 100%);
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.23);
  transform: scale(1.07);
}
.fab-pencil {
  width: 28px;
  height: 28px;
  stroke: #fff;
}
.post-list {
  list-style: none;
  padding: 0;
  margin: 0;
}
.post-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14px 0;
  border-bottom: 1px solid #eee;
  transition: background 0.13s;
  position: relative;
}
.post-item:hover {
  background: #f7f7fa;
}
.post-info {
  flex: 1;
  cursor: pointer;
  display: flex;
  flex-direction: column;
}
.post-title {
  font-weight: 500;
}
.post-meta {
  color: #888;
  font-size: 13px;
  margin-top: 2px;
}

.empty-message {
  text-align: center;
  color: #aaa;
  margin-top: 40px;
}
</style>
