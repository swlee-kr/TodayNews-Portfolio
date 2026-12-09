<template>
  <transition name="fade">
    <div v-if="isOpen" class="overlay" @click.self="closeModal">
      <div
        ref="dialogRef"
        class="dialog stock"
        role="dialog"
        aria-modal="true"
        aria-labelledby="stock-title"
        tabindex="-1"
      >
        <header class="head">
          <div class="head-icon"><AppIcon name="trending-up" :size="22" /></div>
          <div>
            <h2 id="stock-title" class="title">AI 주가 예측</h2>
            <p class="sub">종목명을 입력하면 AI가 예상 흐름을 그래프로 보여줘요.</p>
          </div>
          <button class="icon-btn close" aria-label="닫기" @click="closeModal">
            <AppIcon name="x" />
          </button>
        </header>

        <div class="body">
          <form class="search-row" @submit.prevent="searchStock">
            <label class="search">
              <span class="sr-only">종목명</span>
              <AppIcon name="search" :size="18" class="search-icon" />
              <input
                ref="inputRef"
                name="stock"
                autocomplete="off"
                spellcheck="false"
                v-model="searchQuery"
                class="input search-input"
                placeholder="예: 삼성전자…"
                :aria-invalid="!!error"
                aria-describedby="stock-error"
              />
            </label>
            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? "예측 중…" : "예측하기" }}
            </button>
          </form>

          <div class="quick" aria-label="자주 찾는 종목">
            <span class="quick-label">자주 찾는 종목</span>
            <button
              v-for="name in popular"
              :key="name"
              type="button"
              class="quick-chip"
              :disabled="loading"
              @click="selectStock(name)"
            >
              {{ name }}
            </button>
          </div>

          <p v-if="error" id="stock-error" class="error" role="alert">
            <AppIcon name="alert-triangle" :size="16" />
            {{ error }}
          </p>

          <div class="result" aria-live="polite">
            <div v-if="loading" class="state">
              <div class="spinner"></div>
              <p>{{ searchQuery }} 데이터를 분석하고 있어요…</p>
            </div>

            <div v-else-if="prediction" class="prediction">
              <div class="prediction-head">
                <h3 class="prediction-title">{{ selectedStock }}</h3>
                <span class="badge">AI 예측</span>
              </div>
              <div class="prediction-body">
                <img
                  v-if="isPredictionImageUrl"
                  :src="prediction"
                  width="800"
                  height="450"
                  :alt="`${selectedStock} 주가 예측 그래프`"
                />
                <p v-else class="prediction-text">{{ prediction }}</p>
              </div>
            </div>

            <div v-else-if="failed" class="state">
              <AppIcon name="alert-triangle" />
              <p class="state-title">예측 결과를 가져오지 못했어요</p>
              <p>종목명을 확인하거나 잠시 후 다시 시도해주세요.</p>
              <button type="button" class="btn btn-ghost" @click="searchStock">
                <AppIcon name="refresh" />
                다시 시도
              </button>
            </div>

            <div v-else class="state placeholder">
              <AppIcon name="trending-up" />
              <p>예측할 종목을 검색하거나 위에서 골라보세요.</p>
            </div>
          </div>
        </div>

        <footer class="disclaimer">
          <AppIcon name="info" :size="16" />
          예측 결과는 참고용이며 투자 결과를 보장하지 않습니다. 투자의 책임은
          본인에게 있습니다.
        </footer>
      </div>
    </div>
  </transition>
</template>

<script>
import axios from "axios";
import AppIcon from "./AppIcon.vue";
import { trapFocus } from "@/utils/focusTrap";

export default {
  name: "StockPrediction",
  components: { AppIcon },
  props: {
    isOpen: {
      type: Boolean,
      required: true,
    },
  },
  emits: ["close"],
  data() {
    return {
      searchQuery: "",
      prediction: "",
      selectedStock: "",
      loading: false,
      error: "",
      failed: false,
      popular: ["삼성전자", "SK하이닉스", "현대차", "NAVER", "카카오", "LG에너지솔루션"],
    };
  },
  watch: {
    isOpen(open) {
      if (open) {
        document.addEventListener("keydown", this.onKey);
        document.body.style.overflow = "hidden";
        this.$nextTick(() => this.$refs.inputRef?.focus());
      } else {
        document.removeEventListener("keydown", this.onKey);
        document.body.style.overflow = "";
      }
    },
  },
  beforeUnmount() {
    document.removeEventListener("keydown", this.onKey);
  },
  methods: {
    onKey(e) {
      if (e.key === "Escape") this.closeModal();
      trapFocus(e, this.$refs.dialogRef);
    },
    closeModal() {
      this.$emit("close");
    },

    async searchStock() {
      if (!this.searchQuery.trim()) {
        this.error = "종목명을 입력해주세요.";
        return;
      }

      this.loading = true;
      this.error = "";
      this.failed = false;
      this.prediction = "";

      try {
        const response = await axios.get(
          `https://openai.highbuff.com/?method=portfolioAI&name=${encodeURIComponent(
            this.searchQuery
          )}`,
          {
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
            },
          }
        );

        if (response.data) {
          this.prediction = response.data;
          this.selectedStock = this.searchQuery;
        } else {
          this.failed = true;
          this.error = "예측 데이터를 불러올 수 없습니다.";
        }
      } catch (error) {
        this.failed = true;
        if (error.response && error.response.status === 429) {
          this.error = "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.";
        } else {
          const status = error.response?.status;
          this.error =
            status >= 500
              ? `예측 서버가 응답하지 않아요 (${status}).`
              : status
              ? error.response.data?.message || `요청을 처리하지 못했어요 (${status}).`
              : "네트워크 연결을 확인해주세요.";
        }
      } finally {
        this.loading = false;
      }
    },

    selectStock(stockName) {
      this.searchQuery = stockName;
      this.searchStock();
    },
  },
  computed: {
    isPredictionImageUrl() {
      return (
        typeof this.prediction === "string" &&
        /\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(this.prediction)
      );
    },
  },
};
</script>

<style scoped>
.stock {
  max-width: 860px;
}

.stock:focus {
  outline: none;
}

.head {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 24px 28px;
  border-bottom: 1px solid var(--line);
}

.head-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--up-soft);
  color: var(--up);
}

.title {
  font-size: 20px;
  font-weight: 800;
  color: var(--ink);
}

.sub {
  font-size: 14px;
  color: var(--text-3);
}

.close {
  margin-left: auto;
  align-self: flex-start;
}

.body {
  padding: 24px 28px;
}

.search-row {
  display: flex;
  gap: 8px;
}

.search {
  position: relative;
  flex: 1;
}

.search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-3);
  pointer-events: none;
}

.search-input {
  padding-left: 40px;
}

.search-row .btn {
  min-height: 46px;
  min-width: 110px;
}

.quick {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
}

.quick-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-3);
  margin-right: 4px;
}

.quick-chip {
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid var(--line-strong);
  border-radius: 999px;
  background: var(--surface);
  font-size: 14px;
  font-weight: 600;
  color: var(--text-2);
  cursor: pointer;
  transition: border-color 0.15s var(--ease), color 0.15s var(--ease),
    background-color 0.15s var(--ease);
}

.quick-chip:hover:not(:disabled) {
  border-color: var(--ink);
  color: var(--ink);
  background: var(--surface-2);
}

.quick-chip:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.error {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  background: var(--danger-soft);
  color: var(--danger);
  font-size: 14px;
  font-weight: 600;
}

.result {
  margin-top: 20px;
  min-height: 280px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--paper);
  display: flex;
  flex-direction: column;
}

.result .state {
  flex: 1;
  justify-content: center;
}

.prediction {
  padding: 20px;
}

.prediction-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.prediction-title {
  font-size: 20px;
  font-weight: 800;
  color: var(--ink);
}

.badge {
  padding: 3px 8px;
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 12px;
  font-weight: 700;
}

.prediction-body {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  padding: 12px;
}

.prediction-body img {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 6px;
}

.prediction-text {
  white-space: pre-wrap;
  line-height: 1.7;
  color: var(--text-2);
}

.disclaimer {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 14px 28px;
  border-top: 1px solid var(--line);
  background: var(--warn-soft);
  color: var(--warn-text);
  font-size: 13px;
  font-weight: 500;
  border-radius: 0 0 20px 20px;
}

.disclaimer svg {
  flex-shrink: 0;
  margin-top: 2px;
}

@media (max-width: 640px) {
  .head,
  .body {
    padding-left: 20px;
    padding-right: 20px;
  }
  .search-row {
    flex-direction: column;
  }
  .disclaimer {
    padding: 12px 20px;
    border-radius: 0;
  }
}
</style>
