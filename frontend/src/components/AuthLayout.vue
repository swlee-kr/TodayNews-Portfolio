<template>
  <div class="auth">
    <aside class="brand-panel">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">T</span>
        <span translate="no">TodayNews</span>
      </div>
      <div class="pitch">
        <h1 class="pitch-title">바쁜 아침,<br />경제 뉴스는 3분이면 충분해요</h1>
        <ul class="features">
          <li>
            <AppIcon name="sparkles" :size="18" />
            연합뉴스 기사를 AI가 핵심만 요약
          </li>
          <li>
            <AppIcon name="trending-up" :size="18" />
            관심 종목의 AI 주가 예측 그래프
          </li>
          <li>
            <AppIcon name="messages" :size="18" />
            투자자끼리 의견을 나누는 자유게시판
          </li>
        </ul>
      </div>
      <p class="fine">요약과 예측은 참고용이며 투자 판단의 책임은 본인에게 있습니다.</p>
    </aside>

    <section class="form-panel">
      <div class="form-wrap">
        <nav class="switch" aria-label="로그인 또는 회원가입">
          <router-link to="/login" class="switch-link" active-class="active">
            로그인
          </router-link>
          <router-link to="/register" class="switch-link" active-class="active">
            회원가입
          </router-link>
        </nav>
        <h2 class="form-title">{{ title }}</h2>
        <p class="form-sub">{{ subtitle }}</p>
        <slot />
      </div>
    </section>
  </div>
</template>

<script setup>
import { defineProps } from "vue";
import AppIcon from "./AppIcon.vue";

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: "" },
});
</script>

<style scoped>
.auth {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(380px, 5fr) 7fr;
}

.brand-panel {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 40px;
  padding: 40px 48px;
  background: radial-gradient(
      120% 80% at 0% 100%,
      rgba(31, 79, 216, 0.35) 0%,
      transparent 60%
    ),
    var(--ink);
  color: #fff;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 19px;
  font-weight: 800;
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: #fff;
  color: var(--ink);
  font-weight: 800;
}

.pitch-title {
  font-size: clamp(26px, 2.6vw, 34px);
  line-height: 1.3;
  font-weight: 800;
  letter-spacing: -0.03em;
}

.features {
  margin: 28px 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.features li {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 16px;
  color: #d5dcea;
}

.features svg {
  color: #8fb0ff;
  flex-shrink: 0;
}

.fine {
  font-size: 13px;
  color: #8e9ab0;
}

.form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
  background: var(--surface);
}

.form-wrap {
  width: 100%;
  max-width: 400px;
}

.switch {
  display: inline-flex;
  padding: 4px;
  margin-bottom: 32px;
  background: var(--surface-2);
  border-radius: 10px;
}

.switch-link {
  min-width: 88px;
  padding: 8px 14px;
  border-radius: 8px;
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  color: var(--text-3);
  text-decoration: none;
  transition: background-color 0.15s var(--ease), color 0.15s var(--ease);
}

.switch-link:hover {
  color: var(--text);
}

.switch-link.active {
  background: var(--surface);
  color: var(--ink);
  box-shadow: var(--shadow-sm);
}

.form-title {
  font-size: 28px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink);
}

.form-sub {
  margin-top: 6px;
  margin-bottom: 28px;
  color: var(--text-3);
}

@media (max-width: 860px) {
  .auth {
    grid-template-columns: 1fr;
  }
  .brand-panel {
    padding: 28px 24px;
    gap: 20px;
  }
  .features,
  .fine {
    display: none;
  }
  .pitch-title {
    font-size: 22px;
  }
}
</style>
