<template>
  <div class="home">
    <AppIntro @show-stock-prediction="ui.openStockPrediction()" />
    <NewsSection />
  </div>
</template>

<script setup>
import AppIntro from "../components/AppIntro.vue";
import NewsSection from "../components/NewsSection.vue";
import { useUiStore } from "@/stores/ui";

const ui = useUiStore();
</script>
