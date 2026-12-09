package finalproject.springbackend.backend.controller;

import finalproject.springbackend.backend.dto.NewsItem;
import finalproject.springbackend.backend.dto.PageResponse;
import finalproject.springbackend.backend.repository.NewsRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/news")
public class NewsController {
    static final int MAX_SIZE = 100;

    private final NewsRepository newsRepo;

    public NewsController(NewsRepository newsRepo) {
        this.newsRepo = newsRepo;
    }

    /** 최신순 카드뉴스. 분류·검색어로 거르고 page(0부터)·size로 나눠 받는다. */
    @GetMapping
    public PageResponse<NewsItem> getNews(@RequestParam(required = false) String category,
                                          @RequestParam(required = false) String q,
                                          @RequestParam(defaultValue = "0") int page,
                                          @RequestParam(defaultValue = "24") int size) {
        String cat = (category == null || category.isBlank() || category.equals("전체")) ? null : category;
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_SIZE),
                Sort.by(Sort.Order.desc("pubDate"), Sort.Order.desc("id")));
        String like = likePattern(q);
        var result = like != null ? newsRepo.searchItems(cat, like, pageable)
                : cat != null ? newsRepo.findItemsByCategory(cat, pageable)
                : newsRepo.findItems(pageable);
        return PageResponse.of(result, n -> n);
    }

    /** 분류 탭에 표시할 건수. {"전체": n, "정치": n, ...} */
    @GetMapping("/counts")
    public Map<String, Long> counts() {
        Map<String, Long> result = new LinkedHashMap<>();
        long total = 0;
        for (Object[] row : newsRepo.countGroupByCategory()) {
            long c = (Long) row[1];
            total += c;
            if (row[0] != null) result.put((String) row[0], c);
        }
        Map<String, Long> withTotal = new LinkedHashMap<>();
        withTotal.put("전체", total);
        withTotal.putAll(result);
        return withTotal;
    }

    static String likePattern(String q) {
        if (q == null || q.isBlank()) return null;
        String escaped = q.trim().toLowerCase().replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
