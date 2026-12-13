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
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(async (to) => {
  const authStore = useAuthStore();
  // 새로고침 직후에는 로그인 쿠키가 살아 있는지 서버에 먼저 확인한다
  await authStore.restore();

  if (to.meta.requiresAuth && !authStore.isLoggedIn) return "/login";

  // 관리자 페이지는 ADMIN만 (실제 차단은 서버의 /api/admin 권한 검사가 맡는다)
  if (to.meta.requiresAdmin && !authStore.isAdmin) return "/";

  // 로그인된 상태에서 로그인·가입 페이지에 오면 홈으로
  if ((to.name === "login" || to.name === "register") && authStore.isLoggedIn) return "/";

  return true;
});

export default router;
