import { defineStore } from "pinia";
import { http } from "@/utils/http";

/**
 * 로그인 상태. 토큰은 HttpOnly 쿠키에 있어 여기에 두지 않고, 화면 표시용 사용자 정보만 메모리에 둔다.
 * 새로고침하면 /auth/me로 쿠키가 아직 유효한지 서버에 물어 되살린다.
 */
let restoring = null;

export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null, // { id, email, name, role }
    checked: false, // 서버에 로그인 여부를 한 번 확인했는지
  }),
  getters: {
    isLoggedIn: (state) => !!state.user,
    isAdmin: (state) => state.user?.role === "ADMIN",
  },
  actions: {
    setUser(user) {
      this.user = user;
      this.checked = true;
    },
    clear() {
      this.user = null;
    },
    /** 앱을 처음 열 때 한 번만 서버에 묻는다 */
    restore() {
      if (this.checked) return Promise.resolve();
      if (!restoring) {
        // 예전 버전이 localStorage에 남긴 토큰은 지운다
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        restoring = http
          .get("/auth/me")
          .then((res) => (this.user = res.data))
          .catch(() => (this.user = null))
          .finally(() => {
            this.checked = true;
            restoring = null;
          });
      }
      return restoring;
    },
    async logout() {
      try {
        await http.post("/auth/logout");
      } finally {
        this.clear();
      }
    },
  },
});
