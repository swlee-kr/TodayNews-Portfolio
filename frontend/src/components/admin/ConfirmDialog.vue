<template>
  <transition name="fade">
    <div v-if="open" class="overlay" @click.self="$emit('cancel')">
      <div
        ref="dialogRef"
        class="dialog confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        @keydown="onKeydown"
      >
        <div class="confirm-icon" :class="{ danger }" aria-hidden="true">
          <AppIcon :name="danger ? 'alert-triangle' : 'info'" :size="22" />
        </div>
        <h2 id="confirm-title" class="confirm-title">{{ title }}</h2>
        <p id="confirm-desc" class="confirm-desc">{{ message }}</p>
        <div class="confirm-actions">
          <button ref="cancelRef" class="btn btn-ghost" @click="$emit('cancel')">취소</button>
          <button class="btn" :class="danger ? 'btn-danger' : 'btn-primary'" @click="$emit('confirm')">
            {{ confirmLabel }}
          </button>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { ref, watch, nextTick, defineProps, defineEmits } from "vue";
import AppIcon from "../AppIcon.vue";
import { trapFocus } from "@/utils/focusTrap";

const props = defineProps({
  open: Boolean,
  title: { type: String, default: "" },
  message: { type: String, default: "" },
  confirmLabel: { type: String, default: "확인" },
  danger: Boolean,
});
const emit = defineEmits(["confirm", "cancel"]);

const dialogRef = ref(null);
const cancelRef = ref(null);
let lastFocus = null;

watch(
  () => props.open,
  async (v) => {
    if (v) {
      lastFocus = document.activeElement;
      await nextTick();
      cancelRef.value?.focus();
    } else {
      lastFocus?.focus?.();
    }
  }
);

function onKeydown(e) {
  if (e.key === "Escape") emit("cancel");
  else trapFocus(e, dialogRef.value);
}
</script>

<style scoped>
.confirm {
  max-width: 420px;
  padding: 28px 28px 24px;
}
.confirm-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--accent-soft);
  color: var(--accent);
  margin-bottom: 16px;
}
.confirm-icon.danger {
  background: var(--danger-soft);
  color: var(--danger);
}
.confirm-title {
  margin: 0 0 8px;
  font-size: 19px;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.confirm-desc {
  margin: 0;
  color: var(--text-2);
  line-height: 1.6;
  word-break: keep-all;
}
.confirm-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 24px;
}
</style>
