import { defineStore } from "pinia";

export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null, // 사용자 객체 (예: { id: 1, email: 'test@example.com', name: '사용자' })
    token: null, // JWT 토큰
  }),
  getters: {
    isLoggedIn: (state) => !!state.token, // 로그인 여부
    getUser: (state) => state.user,
    getToken: (state) => state.token,
  },
  actions: {
    // 로그인 액션: 사용자 정보와 토큰을 설정하고 localStorage에 저장
    login(userData) {
      this.user = userData.user; // 백엔드 응답 구조에 따라 조정 필요
      this.token = userData.token; // 백엔드 응답 구조에 따라 조정 필요
      localStorage.setItem("user", JSON.stringify(this.user));
      localStorage.setItem("token", this.token);
    },
    // 로그아웃 액션: 사용자 정보와 토큰을 초기화하고 localStorage에서 제거
    logout() {
      this.user = null;
      this.token = null;
      localStorage.removeItem("user");
      localStorage.removeItem("token");
    },
    // 애플리케이션 초기 로드 시 localStorage에서 사용자 정보와 토큰을 로드하는 액션
    init() {
      const savedUser = localStorage.getItem("user");
      const savedToken = localStorage.getItem("token");
      if (savedUser && savedToken) {
        this.user = JSON.parse(savedUser);
        this.token = savedToken;
      }
    },
  },
});
