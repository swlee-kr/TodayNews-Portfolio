<template>
  <div class="post-detail-container" v-if="post">
    <button class="back-arrow-btn" @click="goBack" aria-label="목록으로">
      <span class="arrow"></span>
      <span class="back-text">목록</span>
    </button>

    <button
      v-if="post.author?.name === authStore.user.name"
      class="post-delete-x-btn"
      @click="deletePost(post.id)"
      title="게시글 삭제"
      aria-label="게시글 삭제"
    >
      ×
    </button>
    <h2 class="post-title">{{ post.title }}</h2>
    <div class="post-meta">
      {{ post.author?.name || "알 수 없음" }} · {{ formatDate(post.createdAt) }}
    </div>
    <div class="post-content">{{ post.content }}</div>

    <div class="comment-section">
      <h3>댓글 {{ comments.length }}</h3>
      <div class="comment-list">
        <div
          v-for="comment in sortedComments"
          :key="comment.id"
          class="comment-item"
        >
          <div class="comment-header">
            <span class="comment-author">{{ comment.authorName }}</span>
            <span class="comment-date">{{
              formatDate(comment.createdAt)
            }}</span>
            <button
              v-if="comment.authorName === authStore.user.name"
              class="comment-delete-btn"
              @click="deleteComment(comment.id)"
              title="댓글 삭제"
            >
              ×
            </button>
          </div>
          <div class="comment-content">{{ comment.content }}</div>
        </div>
      </div>

      <div class="comment-form">
        <textarea
          v-model="newComment"
          class="comment-input"
          placeholder="댓글을 입력하세요"
          :rows="1"
          @keydown.enter.exact.prevent="submitComment"
          @keydown.shift.enter.stop
        ></textarea>
      </div>
    </div>
  </div>
  <div v-else class="empty-message">해당 글을 찾을 수 없습니다.</div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";

const authStore = useAuthStore();
const newComment = ref("");
const post = ref(null);
const comments = ref([]);
const route = useRoute();
const router = useRouter();

const sortedComments = computed(() =>
  [...comments.value].sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
  )
);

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
    alert("삭제되었습니다.");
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
        authorId: authStore.user.id,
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
  const res = await fetch(
    `/api/posts/${route.params.id}/comments/${commentId}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${authStore.token}` },
    }
  );
  if (res.ok) await loadComments();
  else alert("삭제 실패");
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString() + " " + d.toLocaleTimeString();
}
function goBack() {
  router.push("/board");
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
  }
});
</script>

<style scoped>
.post-detail-container {
  position: relative;
  max-width: 700px;
  margin: 40px auto;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.07);
  padding: 32px;
  padding-top: 56px;
}
.back-arrow-btn {
  position: absolute;
  top: 24px;
  left: 24px;
  display: flex;
  align-items: center;
  background: none;
  border: none;
  color: #4a5568;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  padding: 6px 16px 6px 6px;
  border-radius: 24px;
  transition: background 0.15s;
  z-index: 10;
}
.back-arrow-btn:hover {
  background: #f2f4fa;
}
.arrow {
  display: inline-block;
  width: 16px;
  height: 16px;
  margin-right: 6px;
  border-left: 3px solid #667eea;
  border-bottom: 3px solid #667eea;
  transform: rotate(45deg);
  margin-top: 2px;
}
.back-text {
  font-size: 1.05rem;
  color: #667eea;
  font-weight: 600;
  letter-spacing: -0.5px;
}
.post-title {
  font-size: 2rem;
  margin-bottom: 10px;
}
.post-meta {
  color: #888;
  font-size: 14px;
  margin-bottom: 24px;
}
.post-content {
  font-size: 1.1rem;
  margin-bottom: 32px;
  white-space: pre-line;
}
.empty-message {
  text-align: center;
  color: #aaa;
  margin-top: 40px;
}
.comment-section {
  margin-top: 40px;
  border-top: 1px solid #eee;
  padding-top: 20px;
}
.comment-list {
  margin: 20px 0;
}
.comment-item {
  min-height: 80px;
  padding: 15px;
  border: 1px solid #eee;
  border-radius: 8px;
  margin-bottom: 15px;
  background: #fafbfc;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.comment-header {
  display: flex;
  align-items: center;
  gap: 8px;
}
.comment-author {
  font-weight: 600;
  color: #334;
}
.comment-date {
  color: #888;
  font-size: 0.9em;
  margin-left: auto;
}
.post-delete-x-btn {
  position: absolute;
  top: 24px;
  right: 24px;
  background: none;
  border: none;
  color: #c00;
  font-size: 2.1em;
  font-weight: bold;
  line-height: 1;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, color 0.15s;
  z-index: 20;
}
.post-delete-x-btn:hover {
  background: #ffeaea;
  color: #a00;
}
.comment-delete-btn:hover {
  background: #ffeaea;
}
.comment-content {
  line-height: 1.6;
  font-size: 1rem;
  color: #222;
  padding-left: 2px;
  min-height: 40px;
  display: flex;
  align-items: center;
}
.comment-form {
  margin-top: 16px;
}
.comment-input {
  width: 100%;
  min-height: 80px;
  max-height: 200px;
  padding: 15px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 1rem;
  line-height: 1.6;
  resize: none;
  box-sizing: border-box;
}
</style>
