import { createRouter, createWebHistory } from "vue-router";
import HomeView from "../views/HomeView.vue";
import LogInView from "../views/LogInView.vue";
import RegisterView from "../views/RegisterView.vue";
import BoardView from "../views/BoardView.vue";
import PostDetailView from "@/views/PostDetailView.vue";
import PostWriteView from "@/views/PostWriteView.vue";
import AdminView from "@/views/AdminView.vue";
import { useAuthStore } from "@/stores/auth";

const routes = [
  {
    path: "/",
    name: "home",
    component: HomeView,
    meta: { requiresAuth: true },
  },
  {
    path: "/login",
    name: "login",
    component: LogInView,
  },
  {
    path: "/register",
    name: "register",
    component: RegisterView,
  },

  {
    path: "/board",
    name: "board",
    component: BoardView,
  },
  {
    path: "/board/:id",
    name: "post-detail",
    component: PostDetailView,
    props: true,
  },
  {
    path: "/board/write",
    name: "post-write",
    component: PostWriteView,
    meta: { requiresAuth: true },
  },
  {
    path: "/admin",
    name: "admin",
    component: AdminView,
    meta: { requiresAuth: true, requiresAdmin: true },
  },
];

const router = createRouter({
  history: createWebHistory(process.env.BASE_URL),
  routes,
});

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore();
  const token = localStorage.getItem("token");

  // 토큰이 있지만 스토어에 없으면 초기화
  if (token && !authStore.token) {
    authStore.init();
  }

  // 인증이 필요한 페이지에 접근할 때
  if (to.meta.requiresAuth) {
    if (!authStore.isLoggedIn) {
      next("/login");
      return;
    }
  }

  // 관리자 페이지는 ADMIN만 (실제 차단은 서버의 /api/admin 권한 검사가 맡는다)
  if (to.meta.requiresAdmin && authStore.user?.role !== "ADMIN") {
    next("/");
    return;
  }

  // 로그인된 상태에서 로그인 페이지 접근 시
  if ((to.name === "login" || to.name === "register") && authStore.isLoggedIn) {
    next("/");
    return;
  }

  next();
});

export default router;
