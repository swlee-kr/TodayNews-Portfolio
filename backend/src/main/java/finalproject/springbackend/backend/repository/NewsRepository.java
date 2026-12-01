package finalproject.springbackend.backend.repository;

import finalproject.springbackend.backend.entity.News;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;


public interface NewsRepository extends JpaRepository<News, Long> {


    boolean existsByLink(String link);
    List<News> findByCategoryOrderByPubDateDesc(String category);
}
