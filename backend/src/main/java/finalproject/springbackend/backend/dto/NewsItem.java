package finalproject.springbackend.backend.dto;

import java.util.Date;

/** 카드뉴스 목록 항목. 기사 원문(rawContent)은 화면에서 쓰지 않으므로 내보내지 않는다. */
public record NewsItem(Long id, String title, String link, String source, String category,
                       Date pubDate, String summarizedContent) {}
