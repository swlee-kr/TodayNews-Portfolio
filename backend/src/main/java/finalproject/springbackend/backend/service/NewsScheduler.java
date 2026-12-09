package finalproject.springbackend.backend.service;

import finalproject.springbackend.backend.entity.News;
import finalproject.springbackend.backend.monitoring.AppMetrics;
import finalproject.springbackend.backend.repository.NewsRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
public class NewsScheduler {
    private static final Logger logger = LoggerFactory.getLogger(NewsScheduler.class);

    private final NewsRepository newsRepo;
    private final PerplexityService perplexityService;
    private final RssParserService rssParser;
    private final AppMetrics metrics;

    // 관리자 화면에서 수집을 눌렀을 때 한 번에 하나만 돌도록
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final AtomicBoolean running = new AtomicBoolean(false);
    private volatile LocalDateTime lastStartedAt;
    private volatile LocalDateTime lastFinishedAt;
    private volatile int lastSavedCount;

    public NewsScheduler(NewsRepository newsRepo, PerplexityService perplexityService,
                         RssParserService rssParser, AppMetrics metrics) {
        this.newsRepo = newsRepo;
        this.perplexityService = perplexityService;
        this.rssParser = rssParser;
        this.metrics = metrics;
    }

    // 카테고리별 RSS
    private static final Map<String, String> FEEDS = Map.of(
            "정치", "https://www.yna.co.kr/rss/politics.xml",
            "경제", "https://www.yna.co.kr/rss/economy.xml",
            "마켓", "https://www.yna.co.kr/rss/market.xml",
            "산업", "https://www.yna.co.kr/rss/industry.xml",
            "세계", "https://www.yna.co.kr/rss/international.xml"
    );

  // @Scheduled(cron = "0 0 */2 * * *") // 2시간마다 실행
    public void fetchAndProcessNews() {
        int[] saved = {0};
        FEEDS.forEach((category, url) -> {
            List<News> newsList = rssParser.parse(url, category);
            for (News news : newsList) {
                if (!newsRepo.existsByLink(news.getLink())) {
                    try {
                        String analysis = metrics.aiSummaryTimer()
                                .recordCallable(() -> perplexityService.analyze(news.getRawContent()));
                        news.setSummarizedContent(analysis);
                        newsRepo.save(news);
                        metrics.newsCollected();
                        saved[0]++;
                    } catch (Exception e) {
                        metrics.newsCollectFailed();
                        logger.warn("뉴스 처리 실패: {}", news.getLink(), e);
                    }
                }
            }
        });
        lastSavedCount = saved[0];
    }

    /** 백그라운드에서 수집을 시작한다. 이미 돌고 있으면 false. */
    public boolean startAsync() {
        if (!running.compareAndSet(false, true)) {
            return false;
        }
        lastStartedAt = LocalDateTime.now();
        executor.submit(() -> {
            try {
                fetchAndProcessNews();
            } finally {
                lastFinishedAt = LocalDateTime.now();
                running.set(false);
            }
        });
        return true;
    }

    public boolean isRunning() { return running.get(); }
    public LocalDateTime getLastStartedAt() { return lastStartedAt; }
    public LocalDateTime getLastFinishedAt() { return lastFinishedAt; }
    public int getLastSavedCount() { return lastSavedCount; }
}
