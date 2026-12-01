<template>
  <div class="intro-container">
    <div class="intro-content">
      <h1>AI 투자전략</h1>
      <p>매일 업데이트되는 최신 주식 정보와 투자 전략을 만나보세요.</p>
      <button class="stock-prediction-button" @click="showStockPrediction">
        <span class="button-inner-content">
          <i class="fas fa-chart-line"></i> 주가 예측
        </span>
      </button>
    </div>
  </div>
</template>

<script>
export default {
  name: "AppIntro",
  methods: {
    showStockPrediction() {
      this.$emit("show-stock-prediction");
    },
  },
};
</script>

<style scoped>
.intro-container {
  position: relative;
  background-image: url("https://media.istockphoto.com/id/1358927461/photo/currency-and-exchange-stock-chart-for-finance-and-economy-display.jpg?s=612x612&w=0&k=20&c=vkAkyHjS9zXQJGw9eQXrD4e7nxGW4xHs-y1Qox-92DA=");
  background-size: cover;
  background-position: center;
  color: white;
  border-radius: 15px;
  overflow: hidden;
  margin-bottom: 2rem;
  padding: 4rem 2rem;
}

.intro-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
}

.intro-content h1 {
  font-size: 2.5rem;
  margin-bottom: 1rem;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
}

.intro-content p {
  font-size: 1.2rem;
  margin-bottom: 2rem;
  opacity: 0.97;
  color: #fff;
  font-weight: bold;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.45);
}
.stock-prediction-button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  padding: 15px 30px;
  border-radius: 30px;
  font-size: 16px;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  gap: 10px;
  transition: all 0.3s ease;
  justify-content: center;
}

.stock-prediction-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
}

.button-inner-content {
  display: flex;
  justify-content: center;
  align-items: center;
}

.stock-prediction-button i {
  font-size: 18px;
}

.stock-prediction-button span {
  /* display: inline-block; 제거 */
}
</style>
