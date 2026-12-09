<template>
  <section class="masthead">
    <div class="container masthead-inner" data-enter>
      <div class="copy">
        <p class="dateline num">{{ today }}</p>
        <h1 class="title">오늘의 경제 뉴스,<br />AI가 핵심만 정리했습니다</h1>
        <p class="lede">
          연합뉴스 기사를 카테고리별로 모으고 요약과 관련 종목까지 한 번에
          보여드려요.
        </p>
      </div>
      <div class="cta card">
        <div class="cta-icon"><AppIcon name="trending-up" :size="22" /></div>
        <div class="cta-text">
          <p class="cta-title">관심 종목의 흐름이 궁금하다면</p>
          <p class="cta-sub">종목명만 입력하면 AI 예측 그래프를 보여드려요.</p>
        </div>
        <button class="btn btn-primary" @click="$emit('show-stock-prediction')">
          주가 예측하기
          <AppIcon name="arrow-right" />
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { defineEmits } from "vue";
import AppIcon from "./AppIcon.vue";

defineEmits(["show-stock-prediction"]);

const today = new Intl.DateTimeFormat("ko-KR", {
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long",
}).format(new Date());
</script>

<style scoped>
.masthead {
  background: var(--surface);
  border-bottom: 1px solid var(--line);
}

.masthead-inner {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: end;
  gap: 32px;
  padding-top: 48px;
  padding-bottom: 40px;
}

.dateline {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-3);
  margin-bottom: 12px;
}

.title {
  font-size: clamp(28px, 4vw, 40px);
  line-height: 1.25;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--ink);
  text-wrap: balance;
}

.lede {
  margin-top: 14px;
  max-width: 520px;
  font-size: 17px;
  color: var(--text-2);
}

.cta {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 14px;
  width: 360px;
  padding: 20px;
  background: var(--paper);
  box-shadow: none;
}

.cta-icon {
  grid-row: span 2;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--up-soft);
  color: var(--up);
}

.cta-title {
  font-weight: 700;
}

.cta-sub {
  font-size: 14px;
  color: var(--text-3);
}

.cta .btn {
  grid-column: 1 / -1;
  margin-top: 14px;
}

@media (max-width: 860px) {
  .masthead-inner {
    grid-template-columns: 1fr;
    padding-top: 32px;
    padding-bottom: 28px;
  }
  .cta {
    width: 100%;
  }
}
</style>
