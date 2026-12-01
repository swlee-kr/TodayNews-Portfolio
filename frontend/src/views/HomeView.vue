<template>
  <div class="home">
    <AppHeader />
    <AppIntro @show-stock-prediction="handleShowStockPrediction" />
    <NewsSection />
  </div>
</template>

<script>
import { inject } from "vue";
import AppHeader from "../components/AppHeader.vue";
import AppIntro from "../components/AppIntro.vue";
import NewsSection from "../components/NewsSection.vue";

export default {
  name: "HomeView",
  components: {
    AppHeader,
    AppIntro,
    NewsSection,
  },
  setup() {
    const showStockPrediction = inject("showStockPrediction");

    const handleShowStockPrediction = () => {
      if (showStockPrediction) {
        showStockPrediction();
      }
    };

    return {
      handleShowStockPrediction,
    };
  },
};
</script>

<style scoped>
.home {
  width: 100%;
  min-height: 100vh;
}

.intro {
  text-align: center;
  padding: 100px 0;
  background-color: #f5f5f5;
}

.intro-text {
  max-width: 800px;
  margin: 0 auto;
  padding: 40px;
  background-color: rgba(0, 0, 0, 0.5);
  border-radius: 10px;
}

h2 {
  color: #ffffff;
  font-size: 2.5rem;
  margin-bottom: 20px;
}

p {
  color: #ffffff;
  font-size: 1.2rem;
  margin-bottom: 30px;
}

.news-button {
  background-color: #ff7f50;
  border: none;
  padding: 12px 30px;
  color: white;
  font-size: 1.1rem;
  border-radius: 5px;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.news-button:hover {
  background-color: #ff6347;
}
</style>
