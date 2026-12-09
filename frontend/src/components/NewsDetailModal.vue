<template>
  <transition name="fade">
    <div v-if="post" class="overlay" @click.self="close">
      <article
        ref="dialogRef"
        class="dialog detail"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        tabindex="-1"
      >
        <header class="detail-head">
          <div class="meta">
            <span class="chip" :data-cat="post.category">{{ post.category }}</span>
            <span class="date num">{{ formatDate(post.pubDate) }}</span>
            <span class="dot" aria-hidden="true">·</span>
            <span>{{ post.source || "연합뉴스" }}</span>
          </div>
          <button class="icon-btn close" aria-label="닫기" @click="close">
            <AppIcon name="x" />
          </button>
          <h2 id="detail-title" class="title">{{ post.title }}</h2>
        </header>

        <div class="ai-banner">
          <AppIcon name="sparkles" :size="16" />
          AI가 원문을 요약한 내용입니다. 투자 판단 전 원문을 꼭 확인하세요.
        </div>

        <div class="body">
          <template v-if="sections.length">
            <section v-for="(s, i) in sections" :key="i" class="block">
              <h3 v-if="s.heading" class="block-title">{{ s.heading }}</h3>
              <p v-for="(line, j) in s.lines" :key="j" class="block-text">
                {{ line }}
              </p>
            </section>
          </template>
          <p v-else class="empty">요약된 내용이 없습니다.</p>
        </div>

        <footer class="detail-foot">
          <button class="btn btn-ghost" @click="close">닫기</button>
          <a
            v-if="post.link"
            :href="post.link"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-primary"
          >
            원문 기사 보기
            <AppIcon name="external-link" />
          </a>
        </footer>
      </article>
    </div>
  </transition>
</template>

<script setup>
import { computed, watch, nextTick, onBeforeUnmount, ref, defineProps, defineEmits } from "vue";
import AppIcon from "./AppIcon.vue";
import { parseSummary, formatDate } from "@/utils/news";
import { trapFocus } from "@/utils/focusTrap";

const props = defineProps({ post: { type: Object, default: null } });
const emit = defineEmits(["close"]);

const dialogRef = ref(null);
const sections = computed(() => (props.post ? parseSummary(props.post) : []));
let lastFocus = null;

function close() {
  emit("close");
}

function onKey(e) {
  if (e.key === "Escape") close();
  trapFocus(e, dialogRef.value);
}

watch(
  () => props.post,
  async (val) => {
    if (val) {
      lastFocus = document.activeElement;
      document.addEventListener("keydown", onKey);
      document.body.style.overflow = "hidden";
      await nextTick();
      dialogRef.value?.focus();
    } else {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      lastFocus?.focus?.();
    }
  }
);

onBeforeUnmount(() => {
  document.removeEventListener("keydown", onKey);
  document.body.style.overflow = "";
});
</script>

<style scoped>
.detail {
  max-width: 760px;
}

.detail:focus {
  outline: none;
}

.detail-head {
  position: relative;
  padding: 28px 32px 20px;
  border-bottom: 1px solid var(--line);
}

.meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--text-3);
  padding-right: 48px;
}

.close {
  position: absolute;
  top: 20px;
  right: 20px;
}

.title {
  margin-top: 14px;
  font-size: 24px;
  line-height: 1.4;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--ink);
  text-wrap: balance;
}

.ai-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 20px 32px 0;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 14px;
  font-weight: 600;
}

.body {
  padding: 8px 32px 8px;
}

.block {
  padding: 18px 0;
  border-bottom: 1px dashed var(--line);
}

.block:last-child {
  border-bottom: none;
}

.block-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 16px;
  font-weight: 800;
  color: var(--ink);
}

.block-title::before {
  content: "";
  width: 3px;
  height: 16px;
  border-radius: 2px;
  background: var(--accent);
}

.block-text {
  font-size: 16px;
  line-height: 1.8;
  color: var(--text-2);
}

.block-text + .block-text {
  margin-top: 8px;
}

.empty {
  padding: 32px 0;
  text-align: center;
  color: var(--text-3);
}

.detail-foot {
  position: sticky;
  bottom: 0;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px 32px;
  background: var(--surface);
  border-top: 1px solid var(--line);
}

@media (max-width: 640px) {
  .detail-head {
    padding: 24px 20px 16px;
  }
  .title {
    font-size: 20px;
  }
  .ai-banner {
    margin: 16px 20px 0;
  }
  .body {
    padding: 4px 20px;
  }
  .detail-foot {
    padding: 12px 20px;
  }
  .detail-foot .btn {
    flex: 1;
  }
}
</style>
