<template>
  <div class="container page">
    <router-link to="/board" class="back">
      <AppIcon name="arrow-left" :size="18" />
      목록으로
    </router-link>

    <form class="card write" @submit.prevent="submitPost" novalidate>
      <h1 class="write-title">새 글 작성</h1>

      <div class="field">
        <div class="label-row">
          <label class="field-label" for="post-title">제목</label>
          <span class="counter num">{{ title.length }}/100</span>
        </div>
        <input
          id="post-title"
          name="title"
          autocomplete="off"
          v-model="title"
          type="text"
          class="input"
          maxlength="100"
          required
          :aria-invalid="!!titleError"
          aria-describedby="title-error"
          placeholder="예: 금리 동결 이후 은행주 전망…"
        />
        <p v-if="titleError" id="title-error" class="field-error">{{ titleError }}</p>
      </div>

      <div class="field">
        <div class="label-row">
          <label class="field-label" for="post-content">내용</label>
          <span class="counter num">{{ content.length.toLocaleString("ko-KR") }}자</span>
        </div>
        <textarea
          id="post-content"
          name="content"
          autocomplete="off"
          v-model="content"
          class="input"
          rows="12"
          required
          :aria-invalid="!!contentError"
          aria-describedby="content-error"
          placeholder="투자 아이디어나 뉴스에 대한 생각을 자유롭게 적어주세요…"
        ></textarea>
        <p v-if="contentError" id="content-error" class="field-error">{{ contentError }}</p>
      </div>

      <p v-if="error" class="form-error" role="alert">{{ error }}</p>

      <div class="actions">
        <button type="button" class="btn btn-ghost" @click="goBack">취소</button>
        <button type="submit" class="btn btn-primary" :disabled="submitting">
          {{ submitting ? "등록 중…" : "등록하기" }}
        </button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";
import { useRouter, onBeforeRouteLeave } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import AppIcon from "@/components/AppIcon.vue";

const authStore = useAuthStore();
const title = ref("");
const content = ref("");
const error = ref("");
const submitting = ref(false);
const titleError = ref("");
const contentError = ref("");
let saved = false;

const isDirty = () => !saved && (title.value.trim() || content.value.trim());

// 작성 중에 나가면 확인
onBeforeRouteLeave(() => {
  if (isDirty()) return confirm("작성 중인 글이 있어요. 나가면 내용이 사라집니다. 나갈까요?");
  return true;
});
function onBeforeUnload(e) {
  if (isDirty()) {
    e.preventDefault();
    e.returnValue = "";
  }
}
onMounted(() => window.addEventListener("beforeunload", onBeforeUnload));
onBeforeUnmount(() => window.removeEventListener("beforeunload", onBeforeUnload));
const router = useRouter();

async function submitPost() {
  error.value = "";
  titleError.value = title.value.trim() ? "" : "제목을 입력해주세요.";
  contentError.value = content.value.trim() ? "" : "내용을 입력해주세요.";
  if (titleError.value || contentError.value) {
    document.getElementById(titleError.value ? "post-title" : "post-content")?.focus();
    return;
  }
  submitting.value = true;
  try {
    const response = await fetch("/api/posts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authStore.token}`,
      },
      body: JSON.stringify({
        title: title.value,
        content: content.value,
        authorId: authStore.user?.id,
      }),
    });
    if (!response.ok) throw new Error("글 등록에 실패했어요. 잠시 후 다시 시도해주세요.");
    saved = true;
    router.push("/board");
  } catch (e) {
    error.value = e.message;
  } finally {
    submitting.value = false;
  }
}

function goBack() {
  router.push("/board");
}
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

.write {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 32px;
}

.write-title {
  font-size: 24px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink);
}

.label-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.counter {
  font-size: 13px;
  color: var(--text-3);
}

.form-error {
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  color: var(--danger);
  font-size: 14px;
  font-weight: 600;
}

.actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

@media (max-width: 640px) {
  .write {
    padding: 20px;
  }
  .actions .btn {
    flex: 1;
  }
}
</style>
