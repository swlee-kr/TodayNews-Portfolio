package finalproject.springbackend.backend.service;

import finalproject.springbackend.backend.entity.News;
import finalproject.springbackend.backend.repository.NewsRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Map;

@Service
public class NewsScheduler {
    private final NewsRepository newsRepo;
    private final PerplexityService perplexityService;
    private final RssParserService rssParser;

    public NewsScheduler(NewsRepository newsRepo, PerplexityService perplexityService, RssParserService rssParser) {
        this.newsRepo = newsRepo;
        this.perplexityService = perplexityService;
        this.rssParser = rssParser;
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
        FEEDS.forEach((category, url) -> {
            List<News> newsList = rssParser.parse(url, category);
            for (News news : newsList) {
                if (!newsRepo.existsByLink(news.getLink())) {
                    String analysis = perplexityService.analyze(news.getRawContent());
                    news.setSummarizedContent(analysis);
                    newsRepo.save(news);
                }
            }
        });
    }
}
