<template>
  <AuthLayout title="다시 오신 걸 환영해요" subtitle="이메일로 로그인하고 오늘의 뉴스를 확인하세요.">
    <p v-if="registered" class="notice" role="status">
      회원가입이 완료됐어요. 가입한 이메일로 로그인해주세요.
    </p>
    <form class="form" @submit.prevent="handleLogin" novalidate>
      <div class="field">
        <label class="field-label" for="login-email">이메일</label>
        <input
          id="login-email"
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
        <label class="field-label" for="login-password">비밀번호</label>
        <input
          id="login-password"
          name="password"
          v-model="password"
          type="password"
          class="input"
          autocomplete="current-password"
          required
          placeholder="비밀번호 입력…"
        />
      </div>
      <p v-if="error" class="form-error" role="alert">{{ error }}</p>
      <button type="submit" class="btn btn-primary btn-block submit" :disabled="submitting">
        {{ submitting ? "로그인 중…" : "로그인" }}
      </button>
    </form>
    <p class="alt">
      아직 계정이 없나요?
      <router-link to="/register">회원가입</router-link>
    </p>
  </AuthLayout>
</template>

<script>
import axios from "axios";
import { useAuthStore } from "@/stores/auth";
import AuthLayout from "@/components/AuthLayout.vue";

const API_BASE_URL = process.env.VUE_APP_API_BASE_URL || "/api";

export default {
  name: "LoginView",
  components: { AuthLayout },
  data() {
    return {
      email: "",
      password: "",
      error: "",
      submitting: false,
    };
  },
  computed: {
    registered() {
      return this.$route.query.registered === "1";
    },
  },
  methods: {
    async handleLogin() {
      if (!this.email || !this.password) {
        this.error = "이메일과 비밀번호를 모두 입력해주세요.";
        return;
      }
      this.error = "";
      this.submitting = true;
      try {
        const response = await axios.post(
          `${API_BASE_URL}/auth/login`,
          { email: this.email, password: this.password },
          { headers: { "Content-Type": "application/json" } }
        );
        if (response.data.token) {
          const authStore = useAuthStore();
          authStore.login(response.data);
          this.$router.push("/");
        }
      } catch (error) {
        this.error =
          error.response?.data?.message ||
          "로그인에 실패했어요. 이메일과 비밀번호를 확인해주세요.";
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

.form-error,
.notice {
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 600;
}

.form-error {
  background: var(--danger-soft);
  color: var(--danger);
}

.notice {
  margin-bottom: 18px;
  background: var(--accent-soft);
  color: var(--accent);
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
