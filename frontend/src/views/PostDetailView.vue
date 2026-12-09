<template>
  <div class="container page">
    <router-link to="/board" class="back">
      <AppIcon name="arrow-left" :size="18" />
      목록으로
    </router-link>

    <div v-if="loading" class="card state"><div class="spinner"></div></div>

    <template v-else-if="post">
      <article class="card post">
        <header class="post-head">
          <h1 class="post-title">{{ post.title }}</h1>
          <div class="post-meta">
            <span class="avatar" aria-hidden="true">
              {{ (post.author?.name || "?").slice(0, 1) }}
            </span>
            <span class="author">{{ post.author?.name || "알 수 없음" }}</span>
            <span class="num date">{{ formatDate(post.createdAt) }}</span>
            <button
              v-if="isMine(post.author?.name)"
              class="btn btn-ghost danger-btn"
              @click="deletePost(post.id)"
            >
              <AppIcon name="trash" />
              삭제
            </button>
          </div>
        </header>
        <div class="post-content">{{ post.content }}</div>
      </article>

      <section class="card comments" aria-labelledby="comments-title">
        <h2 id="comments-title" class="comments-title">
          <AppIcon name="message-circle" :size="18" />
          댓글 <span class="num">{{ comments.length }}</span>
        </h2>

        <p v-if="comments.length === 0" class="no-comments">
          첫 댓글을 남겨보세요.
        </p>
        <ul v-else class="comment-list">
          <li v-for="comment in sortedComments" :key="comment.id" class="comment">
            <span class="avatar sm" aria-hidden="true">
              {{ (comment.authorName || "?").slice(0, 1) }}
            </span>
            <div class="comment-body">
              <div class="comment-head">
                <span class="author">{{ comment.authorName }}</span>
                <span class="num date">{{ formatDate(comment.createdAt) }}</span>
                <button
                  v-if="isMine(comment.authorName)"
                  class="icon-btn sm-btn"
                  aria-label="댓글 삭제"
                  @click="deleteComment(comment.id)"
                >
                  <AppIcon name="trash" :size="16" />
                </button>
              </div>
              <p class="comment-content">{{ comment.content }}</p>
            </div>
          </li>
        </ul>

        <form class="comment-form" @submit.prevent="submitComment">
          <label for="comment-input" class="sr-only">댓글 입력</label>
          <textarea
            id="comment-input"
            name="comment"
            autocomplete="off"
            v-model="newComment"
            class="input"
            rows="2"
            placeholder="댓글 쓰기… (Enter 등록 · Shift+Enter 줄바꿈)"
            @keydown.enter.exact.prevent="submitComment"
          ></textarea>
          <button
            type="submit"
            class="btn btn-primary"
            aria-label="댓글 등록"
          >
            <AppIcon name="send" />
            등록
          </button>
        </form>
      </section>
    </template>

    <div v-else class="card state">
      <AppIcon name="inbox" />
      <p class="state-title">해당 글을 찾을 수 없어요</p>
      <router-link to="/board" class="btn btn-ghost">목록으로</router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import AppIcon from "@/components/AppIcon.vue";

const authStore = useAuthStore();
const newComment = ref("");
const post = ref(null);
const comments = ref([]);
const loading = ref(true);
const route = useRoute();
const router = useRouter();

const sortedComments = computed(() =>
  [...comments.value].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
);

function isMine(name) {
  return !!name && name === authStore.user?.name;
}

async function loadComments() {
  try {
    const res = await fetch(`/api/posts/${route.params.id}/comments`);
    if (res.ok) {
      comments.value = await res.json();
    }
  } catch (error) {
    console.error("댓글 불러오기 실패:", error);
  }
}

async function deletePost(postId) {
  if (!confirm("정말 이 글을 삭제하시겠습니까?")) return;
  const res = await fetch(`/api/posts/${postId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${authStore.token}` },
  });
  if (res.ok) {
    router.push("/board");
  } else {
    alert("삭제에 실패했습니다.");
  }
}

async function submitComment() {
  if (!newComment.value.trim()) return;
  try {
    const response = await fetch(`/api/posts/${route.params.id}/comments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify({
        content: newComment.value,
        authorId: authStore.user?.id,
      }),
    });
    if (response.ok) {
      newComment.value = "";
      await loadComments();
    }
  } catch (error) {
    alert("댓글 작성에 실패했습니다.");
  }
}

async function deleteComment(commentId) {
  if (!confirm("댓글을 삭제하시겠습니까?")) return;
  const res = await fetch(`/api/posts/${route.params.id}/comments/${commentId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${authStore.token}` },
  });
  if (res.ok) await loadComments();
  else alert("삭제 실패");
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

onMounted(async () => {
  try {
    const res = await fetch(`/api/posts/${route.params.id}`);
    if (res.ok) {
      post.value = await res.json();
      await loadComments();
    } else {
      post.value = null;
    }
  } catch (error) {
    post.value = null;
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.page {
  max-width: 860px;
  padding-top: 32px;
}

.back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 40px;
  margin-bottom: 12px;
  color: var(--text-2);
  font-weight: 600;
  text-decoration: none;
}

.back:hover {
  color: var(--ink);
}

.post {
  padding: 32px;
}

.post-head {
  padding-bottom: 20px;
  border-bottom: 1px solid var(--line);
}

.post-title {
  font-size: 26px;
  line-height: 1.35;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink);
}

.post-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
}

.avatar {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--surface-2);
  color: var(--ink);
  font-weight: 700;
}

.avatar.sm {
  width: 32px;
  height: 32px;
  font-size: 14px;
}

.author {
  font-weight: 700;
}

.date {
  font-size: 14px;
  color: var(--text-3);
}

.danger-btn {
  margin-left: auto;
  min-height: 36px;
  padding: 0 12px;
  font-size: 14px;
}

.danger-btn:hover:not(:disabled) {
  border-color: var(--danger);
  background: var(--danger-soft);
  color: var(--danger);
}

.post-content {
  padding-top: 24px;
  min-height: 160px;
  font-size: 17px;
  line-height: 1.8;
  color: var(--text-2);
  white-space: pre-wrap;
}

.comments {
  margin-top: 16px;
  padding: 24px 32px;
}

.comments-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 17px;
  font-weight: 800;
  color: var(--ink);
}

.no-comments {
  padding: 24px 0;
  color: var(--text-3);
}

.comment-list {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.comment {
  display: flex;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid var(--line);
}

.comment-body {
  flex: 1;
  min-width: 0;
}

.comment-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.comment-head .date {
  font-size: 13px;
}

.sm-btn {
  margin-left: auto;
  width: 32px;
  height: 32px;
}

.sm-btn:hover {
  background: var(--danger-soft);
  color: var(--danger);
}

.comment-content {
  margin-top: 4px;
  color: var(--text-2);
  white-space: pre-wrap;
}

.comment-form {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  margin-top: 16px;
}

.comment-form .input {
  flex: 1;
  min-height: 46px;
}

@media (max-width: 640px) {
  .post,
  .comments {
    padding: 20px;
  }
  .post-title {
    font-size: 22px;
  }
}
</style>
