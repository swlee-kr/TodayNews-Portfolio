<template>
  <div class="auth-page">
    <div class="auth-container">
      <div class="nav-links">
        <router-link to="/login" class="nav-link active">로그인</router-link>
        <router-link to="/register" class="nav-link">회원가입</router-link>
      </div>

      <h1 class="auth-title">로그인</h1>

      <form @submit.prevent="handleLogin">
        <div class="form-group">
          <label class="form-label">이메일</label>
          <input
            type="email"
            class="form-input"
            v-model="email"
            required
            placeholder="이메일을 입력하세요"
          />
        </div>

        <div class="form-group">
          <label class="form-label">비밀번호</label>
          <input
            type="password"
            class="form-input"
            v-model="password"
            required
            placeholder="비밀번호를 입력하세요"
          />
        </div>

        <button type="submit" class="btn-primary">로그인</button>
      </form>
    </div>
  </div>
</template>

<script>
import axios from "axios";
import { useAuthStore } from "@/stores/auth";

const API_BASE_URL = process.env.VUE_APP_API_BASE_URL || "/api";

export default {
  name: "LoginView",
  data() {
    return {
      email: "",
      password: "",
      rememberMe: false,
    };
  },
  methods: {
    async handleLogin() {
      try {
        const response = await axios.post(
          `${API_BASE_URL}/auth/login`,
          {
            email: this.email,
            password: this.password,
          },
          {
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        if (response.data.token) {
          const authStore = useAuthStore();
          authStore.login(response.data);

          if (this.rememberMe) {
            localStorage.setItem("token", response.data.token);
          }

          this.$router.push("/");
        }
      } catch (error) {
        console.error("Login error:", error);
        alert(
          "로그인 실패: " + (error.response?.data?.message || "알 수 없는 오류")
        );
      }
    },
  },
};
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  width: 100%;
  background-color: #f5f5f5;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  box-sizing: border-box; /* 추가 */
}

.auth-container {
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
  padding: 40px;
  width: 100%;
  max-width: 420px;
  box-sizing: border-box; /* 추가 */
}

.auth-title {
  font-size: 28px;
  font-weight: 600;
  text-align: center;
  margin-bottom: 32px;
  color: #333;
}

.form-group {
  margin-bottom: 20px;
  width: 100%; /* 추가 */
}

.form-label {
  display: block;
  font-weight: 500;
  color: #555;
  margin-bottom: 8px;
}

.form-input {
  width: 100%;
  padding: 12px 16px;
  border: 1.5px solid #e1e5e9;
  border-radius: 8px;
  font-size: 16px;
  transition: border-color 0.2s;
  box-sizing: border-box; /* 핵심 수정사항 */
  display: block; /* 추가 */
}

.form-input:focus {
  outline: none;
  border-color: #4f75ff;
}

.checkbox-group {
  display: flex;
  align-items: center;
  margin-bottom: 24px;
  width: 100%; /* 추가 */
}

.checkbox {
  margin-right: 8px;
}

.checkbox-label {
  color: #666;
  font-size: 14px;
}

.btn-primary {
  width: 100%;
  background: #4f75ff;
  color: white;
  border: none;
  padding: 14px;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s;
  box-sizing: border-box; /* 추가 */
  display: block; /* 추가 */
}

.btn-primary:hover {
  background: #3d5fd9;
}

.nav-links {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin-bottom: 20px;
}

.nav-link {
  color: #666;
  text-decoration: none;
  padding: 8px 16px;
  border-radius: 6px;
  transition: all 0.2s;
}

.nav-link.active {
  background: #4f75ff;
  color: white;
}

.nav-link:hover {
  background: #f0f0f0;
}

.nav-link.active:hover {
  background: #3d5fd9;
}

/* 추가: 전체적인 요소들의 box-sizing 설정 */
* {
  box-sizing: border-box;
}
</style>
