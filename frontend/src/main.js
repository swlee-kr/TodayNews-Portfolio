import { createApp } from "vue";
import App from "./App.vue";
import router from "./router";
import { createPinia } from "pinia";
import "./assets/index.css"; // Tailwind CSS 임포트

const app = createApp(App);

app.use(createPinia());
app.use(router);

app.mount("#app");
