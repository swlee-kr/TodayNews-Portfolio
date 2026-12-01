<template>
  <div class="stock-prediction-modal" v-if="isOpen">
    <div class="modal-content">
      <div class="header">
        <h1>📈 AI 주가 예측</h1>
        <p>⚠️ 투자의 책임은 본인에게 있습니다</p>
        <button class="close-button" @click="closeModal">&times;</button>
      </div>

      <div class="card">
        <div class="search-section">
          <h2 class="section-title">종목 검색</h2>
          <div class="search-box">
            <input
              v-model="searchQuery"
              @keyup.enter="searchStock"
              class="search-input"
              placeholder="종목명을 입력하세요 (예: 삼성전자, 현대차)"
            />
            <button
              @click="searchStock"
              class="btn btn-primary"
              :disabled="loading"
            >
              🔍 예측하기
            </button>
          </div>
        </div>

        <div v-if="loading" class="loading">
          <div class="spinner"></div>
          <p>데이터를 불러오는 중입니다...</p>
        </div>

        <div v-if="error" class="error">
          {{ error }}
        </div>

        <div v-if="prediction" class="prediction-section">
          <h2 class="prediction-title">{{ selectedStock }} 예측 결과</h2>
          <div class="prediction-content">
            <img
              v-if="isPredictionImageUrl"
              :src="prediction"
              alt="예측 결과 이미지"
            />
            <div v-else>{{ prediction }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import axios from "axios";

export default {
  name: "StockPrediction",
  props: {
    isOpen: {
      type: Boolean,
      required: true,
    },
  },
  data() {
    return {
      searchQuery: "",
      prediction: "",
      selectedStock: "",
      loading: false,
      error: "",
    };
  },
  methods: {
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
      this.prediction = "";

      try {
        console.log("주식 예측 요청 시작:", this.searchQuery);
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

        console.log("주식 예측 응답:", response);

        if (response.data) {
          this.prediction = response.data;
          this.selectedStock = this.searchQuery;
          console.log("예측 결과 처리 완료:", this.prediction);
        } else {
          console.error("예측 데이터 형식 오류:", response.data);
          this.error = "예측 데이터를 불러올 수 없습니다.";
        }
      } catch (error) {
        console.error("예측 API 에러:", error.response || error);
        if (error.response && error.response.status === 429) {
          this.error = "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.";
        } else {
          this.error = error.response
            ? `API 오류 (${error.response.status}): ${
                error.response.data?.message || "알 수 없는 오류"
              }`
            : "예측 요청 중 오류가 발생했습니다. 종목명을 다시 확인해주세요.";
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
        (this.prediction.endsWith(".png") ||
          this.prediction.endsWith(".jpg") ||
          this.prediction.endsWith(".jpeg") ||
          this.prediction.endsWith(".gif"))
      );
    },
  },
  mounted() {},
};
</script>

<style scoped>
.stock-prediction-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 20px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  padding: 30px;
  max-width: 1200px;
  width: 90%;
  max-height: 90vh;
  overflow-y: auto;
}

.header {
  text-align: center;
  margin-bottom: 40px;
  color: #333;
  position: relative;
}

.header h1 {
  font-size: 2.5rem;
  margin-bottom: 10px;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
}

.header p {
  font-size: 1.1rem;
  color: #dc3545;
  font-weight: bold;
  background-color: #f8d7da;
  padding: 8px 15px;
  border-radius: 8px;
  display: inline-block;
  margin-top: 15px;
  opacity: 1;
}

.close-button {
  position: absolute;
  top: 0px;
  right: 0px;
  background: none;
  border: none;
  font-size: 30px;
  cursor: pointer;
  color: #666;
  padding: 5px;
}

.close-button:hover {
  color: #333;
}

.card {
  background: white;
  border-radius: 20px;
  box-shadow: none;
  padding: 0px;
  margin-bottom: 0px;
  backdrop-filter: none;
  border: none;
}

.search-section {
  margin-bottom: 30px;
}

.search-box {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
}

.search-input {
  flex: 1;
  padding: 15px;
  border: 2px solid #e0e0e0;
  border-radius: 15px;
  font-size: 16px;
  transition: all 0.3s ease;
}

.search-input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.btn {
  padding: 15px 30px;
  border: none;
  border-radius: 15px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: linear-gradient(135deg, #f093fb, #f5576c);
  color: white;
}

.btn-secondary:hover {
  transform: translateY(-2px);
  box-shadow: 0 5px 15px rgba(245, 87, 108, 0.4);
}

.market-cap-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  margin-bottom: 20px;
}

.stock-item {
  background: linear-gradient(135deg, #f6f9fc, #ffffff);
  border: 2px solid #e0e0e0;
  border-radius: 15px;
  padding: 20px;
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
}

.stock-item:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  border-color: #667eea;
}

.stock-item::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #667eea, #764ba2);
}

.stock-name {
  font-size: 1.3rem;
  font-weight: 700;
  color: #333;
  margin-bottom: 10px;
}

.stock-cap {
  font-size: 1.1rem;
  color: #666;
  font-weight: 500;
}

.prediction-section {
  background: linear-gradient(135deg, #ffecd2, #fcb69f);
  border-radius: 20px;
  padding: 30px;
  margin-top: 20px;
}

.prediction-title {
  font-size: 2rem;
  color: #333;
  margin-bottom: 20px;
  text-align: center;
}

.prediction-content {
  background: white;
  border-radius: 15px;
  padding: 25px;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1);
  white-space: pre-wrap;
  line-height: 1.6;
  font-size: 1.1rem;
}

.loading {
  text-align: center;
  padding: 40px;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 5px solid #f3f3f3;
  border-top: 5px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.error {
  background: linear-gradient(135deg, #ff9a9e, #fecfef);
  border-radius: 15px;
  padding: 20px;
  text-align: center;
  color: #721c24;
  font-weight: 600;
}

.section-title {
  font-size: 1.8rem;
  color: #333;
  margin-bottom: 20px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.section-title::before {
  content: "";
  width: 4px;
  height: 30px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  border-radius: 2px;
}

@media (max-width: 768px) {
  .modal-content {
    padding: 20px;
  }
  .header h1 {
    font-size: 2rem;
  }

  .search-box {
    flex-direction: column;
  }

  .market-cap-grid {
    grid-template-columns: 1fr;
  }

  .card {
    padding: 20px;
  }
}
</style>
