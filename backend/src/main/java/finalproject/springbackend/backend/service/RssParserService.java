package finalproject.springbackend.backend.service;

import finalproject.springbackend.backend.entity.News;
import com.rometools.rome.feed.synd.*;
import com.rometools.rome.io.SyndFeedInput;
import com.rometools.rome.io.XmlReader;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLConnection;
import java.time.Duration;
import java.util.*;

@Service
public class RssParserService {
    private static final Logger logger = LoggerFactory.getLogger(RssParserService.class);

    private final Duration connectTimeout;
    private final Duration readTimeout;

    public RssParserService(
            @Value("${rss.connect-timeout:5s}") Duration connectTimeout,
            @Value("${rss.read-timeout:10s}") Duration readTimeout) {
        this.connectTimeout = connectTimeout;
        this.readTimeout = readTimeout;
    }

    public List<News> parse(String feedUrl, String category) {
        List<News> newsList = new ArrayList<>();
        try {
            URLConnection conn = URI.create(feedUrl).toURL().openConnection();
            // 기본값은 무한 대기라, 연합뉴스 서버가 응답하지 않으면 수집이 멈춘다
            conn.setConnectTimeout((int) connectTimeout.toMillis());
            conn.setReadTimeout((int) readTimeout.toMillis());
            try (XmlReader reader = new XmlReader(conn.getInputStream(), conn.getContentType(), true)) {
                SyndFeed feed = new SyndFeedInput().build(reader);
                for (SyndEntry entry : feed.getEntries()) {
                    News news = News.builder()
                            .title(entry.getTitle())
                            .link(entry.getLink())
                            .source("연합뉴스")
                            .category(category)
                            .pubDate(entry.getPublishedDate())
                            .rawContent(entry.getDescription() != null ? entry.getDescription().getValue() : "")
                            .build();
                    newsList.add(news);
                }
            }
        } catch (Exception e) {
            // 한 분류의 RSS가 실패해도 나머지 분류는 계속 수집한다
            logger.warn("RSS 읽기 실패 ({}): {}", category, feedUrl, e);
        }
        return newsList;
    }
}
