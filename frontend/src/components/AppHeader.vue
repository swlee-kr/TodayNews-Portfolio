<template>
  <header class="header">
    <div class="header-content">
      <div v-if="isLoggedIn">
        <button class="hamburger" @click="toggleMenu">☰</button>
        <div v-if="menuOpen" class="menu-dropdown">
          <div class="menu-user-row">
            <span class="menu-user">{{ user?.name }}님</span>
            <button class="logout-mini" @click="handleLogout">로그아웃</button>
          </div>
          <button class="menu-btn" @click="goBoard">투자 자유게시판</button>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, computed } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useRouter } from "vue-router";

const menuOpen = ref(false);
const authStore = useAuthStore();
const router = useRouter();

const isLoggedIn = computed(() => authStore.isLoggedIn);
const user = computed(() => authStore.user);

function toggleMenu() {
  menuOpen.value = !menuOpen.value;
}
function handleLogout() {
  authStore.logout();
  router.push("/login");
}
function goBoard() {
  router.push("/board");
}
</script>

<style scoped>
.header {
  width: 100%;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding: 24px 40px 0 0;
  position: absolute;
  top: 0;
  right: 0;
  z-index: 10;
  background: transparent;
}
.hamburger {
  font-size: 28px;
  background: none;
  border: none;
  cursor: pointer;
}
.menu-dropdown {
  position: absolute;
  right: 40px;
  top: 60px;
  background: white;
  border: 1px solid #ccc;
  border-radius: 10px;
  min-width: 180px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 100;
}
.menu-user-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.menu-user {
  font-weight: bold;
  font-size: 15px;
}
.logout-mini {
  background: #eee;
  color: #666;
  border: none;
  border-radius: 4px;
  padding: 2px 8px;
  font-size: 12px;
  cursor: pointer;
  margin-left: 6px;
  transition: background 0.2s;
}
.logout-mini:hover {
  background: #ffeded;
  color: #d9363e;
}
.menu-btn {
  background: #f6f6f6;
  border: none;
  border-radius: 6px;
  padding: 8px 0;
  cursor: pointer;
  font-size: 15px;
  transition: background 0.2s;
}
.menu-btn:hover {
  background: #e3e3e3;
}
</style>
