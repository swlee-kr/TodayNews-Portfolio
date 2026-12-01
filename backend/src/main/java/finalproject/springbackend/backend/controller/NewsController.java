package finalproject.springbackend.backend.controller;

import finalproject.springbackend.backend.entity.News;
import finalproject.springbackend.backend.repository.NewsRepository;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/news")
@CrossOrigin(origins = "http://localhost:8080")
public class NewsController {
    private final NewsRepository newsRepo;

    public NewsController(NewsRepository newsRepo) {
        this.newsRepo = newsRepo;
    }

    @GetMapping
    public List<News> getNews(@RequestParam(required = false) String category) {
        if (category == null || category.equals("전체")) {
            return newsRepo.findAll();
        } else {
            return newsRepo.findByCategoryOrderByPubDateDesc(category);
        }
    }
}
