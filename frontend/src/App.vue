<template>
  <div id="app">
    <router-view />
    <StockPrediction
      :isOpen="isStockPredictionOpen"
      @close="closeStockPrediction"
    />
  </div>
</template>

<script>
import { provide } from "vue";
import StockPrediction from "./components/StockPrediction.vue";

export default {
  name: "App",
  components: {
    StockPrediction,
  },
  data() {
    return {
      isStockPredictionOpen: false,
    };
  },
  methods: {
    showStockPrediction() {
      this.isStockPredictionOpen = true;
    },
    closeStockPrediction() {
      this.isStockPredictionOpen = false;
    },
  },
  setup() {},
  mounted() {
    provide("showStockPrediction", this.showStockPrediction);
  },
};
</script>

<style>
#app {
  font-family: Avenir, Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-align: center;
  color: #2c3e50;
  background-color: #fff;
}

.intro-container {
  position: relative;
  background-image: url("https://media.istockphoto.com/id/1358927461/photo/currency-and-exchange-stock-chart-for-finance-and-economy-display.jpg?s=612x612&w=0&k=20&c=vkAkyHjS9zXQJGw9eQXrD4e7nxGW4xHs-y1Qox-92DA=");
  background-size: cover;
  background-position: center;
  color: white;
  border-radius: 15px;
  overflow: hidden;
}
</style>
