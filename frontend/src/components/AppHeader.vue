<template>
  <header class="header">
    <div class="container header-inner">
      <router-link to="/" class="brand" aria-label="TodayNews 홈">
        <span class="brand-mark" aria-hidden="true">T</span>
        <span class="brand-name" translate="no">TodayNews</span>
      </router-link>

      <nav class="nav" aria-label="주요 메뉴">
        <router-link to="/" class="nav-link" exact-active-class="is-active">
          <AppIcon name="newspaper" :size="18" />
          <span>뉴스</span>
        </router-link>
        <router-link to="/board" class="nav-link" active-class="is-active">
          <AppIcon name="messages" :size="18" />
          <span>투자 게시판</span>
        </router-link>
        <router-link v-if="isAdmin" to="/admin" class="nav-link" active-class="is-active">
          <AppIcon name="shield" :size="18" />
          <span>관리자</span>
        </router-link>
      </nav>

      <div class="actions">
        <button
          class="btn btn-accent predict-btn"
          aria-label="AI 주가 예측"
          @click="ui.openStockPrediction()"
        >
          <AppIcon name="trending-up" />
          <span class="predict-label">AI 주가 예측</span>
        </button>

        <div v-if="isLoggedIn" class="user" ref="userRef">
          <button
            class="avatar"
            :aria-expanded="menuOpen"
            aria-haspopup="menu"
            aria-label="내 계정 메뉴"
            @click="menuOpen = !menuOpen"
          >
            {{ initial }}
          </button>
          <transition name="pop">
            <div v-if="menuOpen" class="menu" role="menu">
              <div class="menu-head">
                <span class="menu-name">{{ user?.name }}님</span>
                <span class="menu-email">{{ user?.email }}</span>
              </div>
              <button class="menu-item" role="menuitem" @click="handleLogout">
                <AppIcon name="log-out" :size="18" />
                로그아웃
              </button>
            </div>
          </transition>
        </div>
        <router-link v-else to="/login" class="btn btn-ghost">로그인</router-link>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useUiStore } from "@/stores/ui";
import AppIcon from "./AppIcon.vue";

const authStore = useAuthStore();
const ui = useUiStore();
const router = useRouter();

const menuOpen = ref(false);
const userRef = ref(null);

const isLoggedIn = computed(() => authStore.isLoggedIn);
const user = computed(() => authStore.user);
const isAdmin = computed(() => authStore.user?.role === "ADMIN");
const initial = computed(() => (user.value?.name || "?").slice(0, 1));

async function handleLogout() {
  menuOpen.value = false;
  await authStore.logout();
  router.push("/login");
}

function onDocClick(e) {
  if (userRef.value && !userRef.value.contains(e.target)) menuOpen.value = false;
}
function onKey(e) {
  if (e.key === "Escape") menuOpen.value = false;
}

onMounted(() => {
  document.addEventListener("click", onDocClick);
  document.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => {
  document.removeEventListener("click", onDocClick);
  document.removeEventListener("keydown", onKey);
});
</script>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: saturate(180%) blur(12px);
  border-bottom: 1px solid var(--line);
}

.header-inner {
  display: flex;
  align-items: center;
  gap: 32px;
  height: 64px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  color: var(--ink);
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--ink);
  color: #fff;
  font-weight: 800;
  font-size: 17px;
}

.brand-name {
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.nav {
  display: flex;
  gap: 4px;
}

.nav-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 40px;
  padding: 0 14px;
  border-radius: var(--radius-sm);
  color: var(--text-2);
  font-size: 15px;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.15s var(--ease), color 0.15s var(--ease);
}

.nav-link:hover {
  background: var(--surface-2);
  color: var(--text);
}

.nav-link.is-active {
  color: var(--ink);
  background: var(--surface-2);
}

.actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 12px;
}

.predict-btn {
  min-height: 40px;
  padding: 0 14px;
  font-size: 14px;
}

.user {
  position: relative;
}

.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid var(--line-strong);
  background: var(--surface-2);
  color: var(--ink);
  font-weight: 700;
  cursor: pointer;
  transition: border-color 0.15s var(--ease);
}

.avatar:hover {
  border-color: var(--ink);
}

.menu {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  min-width: 220px;
  padding: 6px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}

.menu-head {
  display: flex;
  flex-direction: column;
  padding: 10px 12px 12px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 6px;
}

.menu-name {
  font-weight: 700;
}

.menu-email {
  font-size: 13px;
  color: var(--text-3);
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 40px;
  padding: 0 12px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  font-size: 15px;
  color: var(--text-2);
  cursor: pointer;
  text-align: left;
}

.menu-item:hover {
  background: var(--danger-soft);
  color: var(--danger);
}

.pop-enter-active,
.pop-leave-active {
  transition: opacity 0.15s var(--ease), transform 0.15s var(--ease);
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (max-width: 720px) {
  .header-inner {
    gap: 12px;
  }
  .brand-name,
  .predict-label,
  .nav-link span {
    display: none;
  }
  .nav-link {
    padding: 0 10px;
  }
  .predict-btn {
    width: 40px;
    padding: 0;
  }
}
</style>
