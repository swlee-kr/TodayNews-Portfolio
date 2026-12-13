<template>
  <AuthLayout title="계정 만들기" subtitle="30초면 가입하고 AI 뉴스 요약을 바로 볼 수 있어요.">
    <form class="form" @submit.prevent="handleRegister" novalidate>
      <div class="field">
        <label class="field-label" for="reg-name">이름</label>
        <input
          id="reg-name"
          name="name"
          v-model="name"
          type="text"
          class="input"
          autocomplete="name"
          required
          placeholder="예: 홍길동"
        />
      </div>
      <div class="field">
        <label class="field-label" for="reg-email">이메일</label>
        <input
          id="reg-email"
          name="email"
          spellcheck="false"
          autocapitalize="off"
          v-model="email"
          type="email"
          class="input"
          autocomplete="email"
          required
          placeholder="name@example.com"
        />
      </div>
      <div class="field">
        <label class="field-label" for="reg-password">비밀번호</label>
        <input
          id="reg-password"
          name="password"
          v-model="password"
          type="password"
          class="input"
          autocomplete="new-password"
          required
          minlength="8"
          maxlength="72"
          placeholder="8자 이상…"
        />
      </div>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <button type="submit" class="btn btn-primary btn-block submit" :disabled="submitting">
        {{ submitting ? "가입 중…" : "회원가입" }}
      </button>
    </form>
    <p class="alt">
      이미 계정이 있나요?
      <router-link to="/login">로그인</router-link>
    </p>
  </AuthLayout>
</template>

<script>
import { http } from "@/utils/http";
import AuthLayout from "@/components/AuthLayout.vue";

export default {
  name: "RegisterView",
  components: { AuthLayout },
  data() {
    return {
      name: "",
      email: "",
      password: "",
      error: "",
      submitting: false,
    };
  },
  methods: {
    async handleRegister() {
      if (!this.name || !this.email || !this.password) {
        this.error = "이름, 이메일, 비밀번호를 모두 입력해주세요.";
        return;
      }
      this.error = "";
      this.submitting = true;
      try {
        await http.post("/auth/register", {
          name: this.name,
          email: this.email,
          password: this.password,
        });
        this.$router.push({ path: "/login", query: { registered: "1" } });
      } catch (error) {
        this.error =
          error.response?.data?.message || "회원가입에 실패했어요. 다시 시도해주세요.";
      } finally {
        this.submitting = false;
      }
    },
  },
};
</script>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.submit {
  margin-top: 6px;
  min-height: 48px;
}

.form-error {
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  color: var(--danger);
  font-size: 14px;
  font-weight: 600;
}

.alt {
  margin-top: 24px;
  text-align: center;
  font-size: 14px;
  color: var(--text-3);
}

.alt a {
  font-weight: 700;
  text-decoration: none;
}
</style>
