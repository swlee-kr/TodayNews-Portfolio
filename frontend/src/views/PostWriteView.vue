<template>
  <div class="write-container">
    <h2>글 작성</h2>
    <form @submit.prevent="submitPost" class="write-form">
      <input
        v-model="title"
        type="text"
        placeholder="제목"
        required
        class="write-input"
      />
      <textarea
        v-model="content"
        placeholder="내용"
        required
        class="write-textarea"
      ></textarea>
      <button type="submit" class="submit-btn">등록</button>
      <button type="button" class="back-btn" @click="goBack">취소</button>
    </form>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";

const authStore = useAuthStore();
const title = ref("");
const content = ref("");
const router = useRouter();

async function submitPost() {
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
        authorId: authStore.user.id,
      }),
    });

    if (!response.ok) throw new Error("글 등록 실패");
    router.push("/board");
  } catch (error) {
    alert(error.message);
  }
}

function goBack() {
  router.push("/board");
}
</script>

<style scoped>
.write-container {
  max-width: 700px;
  margin: 40px auto;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.07);
  padding: 32px;
}
.write-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.write-input,
.write-textarea {
  width: 100%;
  border: 1px solid #ccc;
  border-radius: 6px;
  padding: 10px;
  font-size: 16px;
}
.write-textarea {
  min-height: 120px;
  resize: vertical;
}
.submit-btn {
  background: #667eea;
  color: #fff;
  border: none;
  border-radius: 6px;
  padding: 8px 20px;
  font-size: 15px;
  cursor: pointer;
}
.back-btn {
  background: #eee;
  border: none;
  border-radius: 6px;
  padding: 8px 20px;
  font-size: 15px;
  cursor: pointer;
}
</style>
