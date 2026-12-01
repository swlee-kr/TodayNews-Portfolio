package finalproject.springbackend.backend.service;

import finalproject.springbackend.backend.entity.News;
import com.rometools.rome.feed.synd.*;
import com.rometools.rome.io.SyndFeedInput;
import com.rometools.rome.io.XmlReader;
import org.springframework.stereotype.Service;

import java.net.URL;
import java.util.*;

@Service
public class RssParserService {
    public List<News> parse(String feedUrl, String category) {
        List<News> newsList = new ArrayList<>();
        try (XmlReader reader = new XmlReader(new URL(feedUrl))) {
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
        } catch (Exception e) {
            e.printStackTrace();
        }
        return newsList;
    }
}
