<template>
  <div id="app">
    <a href="#main" class="skip-link">본문으로 건너뛰기</a>
    <AppHeader v-if="showChrome" />
    <main id="main" tabindex="-1">
      <router-view />
    </main>
    <footer v-if="showChrome" class="app-footer">
      <div class="container footer-inner">
        <span class="footer-brand">TodayNews</span>
        <span>
          뉴스 출처: 연합뉴스 RSS · 요약은 AI가 생성하며 오류가 있을 수 있습니다.
        </span>
      </div>
    </footer>
    <StockPrediction
      :isOpen="ui.stockPredictionOpen"
      @close="ui.closeStockPrediction()"
    />
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import AppHeader from "./components/AppHeader.vue";
import StockPrediction from "./components/StockPrediction.vue";
import { useUiStore } from "./stores/ui";

const ui = useUiStore();
const route = useRoute();
const showChrome = computed(
  () => !["login", "register"].includes(route.name)
);
</script>

<style>
#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

#app > main {
  flex: 1;
}

#app > main:focus {
  outline: none;
}

.app-footer {
  margin-top: 64px;
  border-top: 1px solid var(--line);
  background: var(--surface);
  font-size: 13px;
  color: var(--text-3);
}

.footer-inner {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  padding-top: 24px;
  padding-bottom: 24px;
}

.footer-brand {
  font-weight: 800;
  color: var(--text-2);
}
</style>
