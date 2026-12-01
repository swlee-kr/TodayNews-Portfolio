<template>
  <div class="news-section">
    <div class="category-search-row">
      <div class="category-tabs">
        <button
          v-for="category in categories"
          :key="category"
          :class="['tab-button', { active: selectedCategory === category }]"
          @click="selectCategory(category)"
        >
          {{ category }}
        </button>
      </div>
      <div class="search-box">
        <input
          type="text"
          v-model="searchQuery"
          placeholder="전체 뉴스 검색..."
          @input="handleSearch"
          @keyup.enter="performSearch"
        />
        <button class="search-button" @click="performSearch">
          <i class="fas fa-search"></i> 검색
        </button>
      </div>
    </div>

    <section class="recent-posts">
      <h2>{{ searchQuery ? "검색 결과" : selectedCategory + " 뉴스" }}</h2>
      <div v-if="loading" class="loading-spinner"></div>
      <div v-else-if="error" class="error-message">
        {{ error }}
      </div>
      <div v-else-if="filteredPosts.length === 0" class="no-results">
        {{ searchQuery ? "검색 결과가 없습니다." : "아직 뉴스가 없습니다." }}
      </div>
      <div v-else class="posts-list">
        <div
          v-for="post in filteredPosts"
          :key="post.id"
          class="post-item"
          @click="showNewsDetail(post)"
        >
          <div class="post-header">
            <span class="category-tag">{{ post.category }}</span>
            <span class="date">{{ formatDate(post.pubDate) }}</span>
          </div>
          <h3>{{ post.title }}</h3>
        </div>
      </div>
    </section>
  </div>
</template>

<script>
import Swal from "sweetalert2";
import axios from "axios";

export default {
  name: "NewsSection",
  data() {
    return {
      selectedCategory: "전체",
      categories: ["전체", "정치", "경제", "마켓", "산업", "세계"],
      allPosts: [],
      loading: false,
      error: null,
      searchQuery: "",
      API_BASE_URL: `${process.env.VUE_APP_API_BASE_URL || "/api"}/news`,
    };
  },
  computed: {
    filteredPosts() {
      let posts = this.allPosts;
      if (this.selectedCategory !== "전체") {
        posts = posts.filter((post) => post.category === this.selectedCategory);
      }
      if (this.searchQuery) {
        const query = this.searchQuery.toLowerCase();
        posts = posts.filter(
          (post) =>
            post.title.toLowerCase().includes(query) ||
            (post.summarizedContent &&
              post.summarizedContent.toLowerCase().includes(query)) ||
            post.source.toLowerCase().includes(query) ||
            post.category.toLowerCase().includes(query)
        );
      }
      return posts;
    },
  },
  methods: {
    async fetchAllNews() {
      this.loading = true;
      this.error = null;
      try {
        const response = await axios.get(this.API_BASE_URL);
        this.allPosts = response.data;
      } catch (err) {
        this.error =
          "뉴스 기사를 불러오는데 실패했습니다. 서버 상태를 확인해주세요.";
      } finally {
        this.loading = false;
      }
    },
    performSearch() {},
    handleSearch() {},
    selectCategory(category) {
      this.selectedCategory = category;
      this.searchQuery = "";
    },
    formatDate(dateString) {
      if (!dateString) return "";
      const d = new Date(dateString);
      return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(
        2,
        "0"
      )}.${String(d.getDate()).padStart(2, "0")}`;
    },
    showNewsDetail(post) {
      let summary = post.summarizedContent;
      try {
        const parsed = JSON.parse(summary);
        summary = parsed["심층분석"] || summary;
      } catch (e) {
        // 무시
      }
      const formattedSummary = summary
        .split("\n")
        .map((line) => {
          if (line.startsWith("[") && line.includes("]")) {
            return `<strong class="summary-category">${line}</strong>`;
          }
          return `<p class="summary-text">${line}</p>`;
        })
        .join("<br>");
      Swal.fire({
        title: post.title,
        html: `
          <div class="news-detail">
            <div class="news-content">
              ${formattedSummary || "요약된 내용이 없습니다."}
            </div>
            <div class="original-link">
              <a href="${post.link}" target="_blank">원본 기사 보기</a>
            </div>
          </div>
        `,
        width: "800px",
        showCloseButton: true,
        showConfirmButton: false,
        customClass: {
          container: "news-popup",
          popup: "news-popup-content",
        },
      });
    },
  },
  mounted() {
    this.fetchAllNews();
  },
};
</script>

<style scoped>
.news-section {
  padding: 20px;
  max-width: 1600px;
  margin: 0 auto;
}


.category-search-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
  margin-bottom: 20px;
  gap: 24px;
}

.category-tabs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.search-box {
  max-width: 400px;
  min-width: 220px;
  flex-shrink: 0;
  display: flex;
  gap: 10px;
  margin-left: auto;
}
.search-box input {
  flex: 1;
  padding: 12px 20px;
  border: 2px solid #e0e0e0;
  border-radius: 25px;
  font-size: 1rem;
  transition: all 0.3s ease;
}
.search-box input:focus {
  outline: none;
  border-color: #3498db;
  box-shadow: 0 0 5px rgba(52, 152, 219, 0.3);
}
.search-button {
  padding: 12px 25px;
  background-color: #3498db;
  color: white;
  border: none;
  border-radius: 25px;
  cursor: pointer;
  transition: background-color 0.3s ease;
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 1rem;
  white-space: nowrap;
}
.search-button:hover {
  background-color: #2980b9;
}

.loading-spinner {
  border: 4px solid rgba(0, 0, 0, 0.1);
  border-top: 4px solid #3498db;
  border-radius: 50%;
  width: 30px;
  height: 30px;
  animation: spin 1s linear infinite;
  margin: 50px auto;
}
@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
.error-message {
  text-align: center;
  padding: 30px;
  color: #e74c3c;
  font-size: 1.2rem;
  background-color: #ffe0e0;
  border: 1px solid #e74c3c;
  border-radius: 8px;
  margin-top: 20px;
}
.no-results {
  text-align: center;
  padding: 40px;
  color: #666;
  font-size: 1.1rem;
  background-color: #f9f9f9;
  border-radius: 8px;
  margin-top: 20px;
}
.tab-button {
  padding: 8px 16px;
  border: none;
  border-radius: 20px;
  background-color: #f0f0f0;
  color: #666;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 0.9rem;
  white-space: nowrap;
}
.tab-button:hover {
  background-color: #e0e0e0;
}
.tab-button.active {
  background-color: #2c3e50;
  color: white;
}
.recent-posts {
  background-color: #f9f9f9;
  padding: 20px;
  border-radius: 8px;
}
.posts-list {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 15px;
  margin: 0 auto;
}
.post-item {
  padding: 15px;
  background: linear-gradient(135deg, #2c3e50, #3498db);
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  cursor: pointer;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;
  height: 150px;
  display: flex;
  flex-direction: column;
}
.post-item:hover {
  transform: translateY(-3px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}
.post-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}
.category-tag {
  background-color: rgba(255, 255, 255, 0.2);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.7rem;
  color: white;
}
.date {
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.7rem;
}
h3 {
  color: white;
  margin: 5px 0;
  font-size: 0.9rem;
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.post-footer {
  margin-top: auto;
}
.source {
  color: rgba(255, 255, 255, 0.7);
  font-size: 0.7rem;
}
:deep(.news-popup-content) {
  max-width: 800px;
  width: 90%;
  border-radius: 16px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  font-family: "Pretendard", -apple-system, BlinkMacSystemFont, system-ui,
    Roboto, sans-serif;
}
:deep(.news-detail) {
  text-align: left;
  padding: 30px;
  background: #ffffff;
  border-radius: 16px;
}
:deep(.news-meta) {
  display: flex;
  gap: 15px;
  margin-bottom: 25px;
  color: #666;
  font-size: 0.9rem;
  flex-wrap: wrap;
  padding-bottom: 15px;
  border-bottom: 1px solid #eee;
}
:deep(.news-meta span) {
  background: #f5f5f5;
  padding: 6px 12px;
  border-radius: 20px;
  font-weight: 500;
}
:deep(.news-content) {
  line-height: 1.8;
  color: #333;
  font-size: 1.1rem;
  margin: 20px 0;
  white-space: pre-line;
  font-weight: 400;
}
:deep(.news-content p) {
  margin-bottom: 1.5em;
  text-align: justify;
  word-break: keep-all;
  letter-spacing: -0.02em;
  line-height: 1.8;
}
:deep(.news-content .category-section) {
  margin: 2em 0;
  padding: 1em;
  background: #f8f9fa;
  border-radius: 8px;
}
:deep(.news-content .category-section h3) {
  color: #2c3e50;
  font-size: 1.1em;
  font-weight: 600;
  margin-bottom: 0.8em;
  padding-bottom: 0.5em;
  border-bottom: 2px solid #e9ecef;
}
:deep(.news-content .category-section p) {
  margin-bottom: 0;
  color: #495057;
}
:deep(.news-content p:first-child) {
  font-size: 1.2em;
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 1.5em;
}
:deep(.news-content p:last-child) {
  margin-bottom: 0;
}
:deep(.original-link) {
  margin-top: 30px;
  text-align: right;
  padding-top: 20px;
  border-top: 1px solid #eee;
}
:deep(.original-link a) {
  color: #3498db;
  text-decoration: none;
  font-weight: 600;
  padding: 10px 20px;
  background: #f8f9fa;
  border-radius: 25px;
  transition: all 0.3s ease;
}
:deep(.original-link a:hover) {
  background: #3498db;
  color: white;
  text-decoration: none;
}
:deep(.swal2-title) {
  font-size: 1.5rem;
  font-weight: 700;
  color: #2c3e50;
  margin-bottom: 20px;
  line-height: 1.4;
}
:deep(.swal2-close) {
  color: #666;
  font-size: 1.5rem;
  transition: all 0.3s ease;
}
:deep(.swal2-close:hover) {
  color: #3498db;
  transform: rotate(90deg);
}
:deep(.summary-category) {
  display: block;
  color: #2c3e50;
  font-size: 1.1em;
  margin: 1.2em 0 0.5em;
  font-weight: 600;
}
:deep(.summary-text) {
  margin: 0.5em 0;
  line-height: 1.7;
  color: #444;
}
:deep(.news-content) {
  white-space: pre-line;
}
</style>
