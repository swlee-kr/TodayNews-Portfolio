import { defineStore } from "pinia";

// 화면 어디서든 주가 예측 모달을 열 수 있도록 하는 UI 상태
export const useUiStore = defineStore("ui", {
  state: () => ({
    stockPredictionOpen: false,
  }),
  actions: {
    openStockPrediction() {
      this.stockPredictionOpen = true;
    },
    closeStockPrediction() {
      this.stockPredictionOpen = false;
    },
  },
});
