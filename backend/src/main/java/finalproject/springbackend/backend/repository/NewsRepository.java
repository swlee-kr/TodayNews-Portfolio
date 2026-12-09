package finalproject.springbackend.backend.repository;

import finalproject.springbackend.backend.entity.News;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;


public interface NewsRepository extends JpaRepository<News, Long> {


    boolean existsByLink(String link);
    List<News> findByCategoryOrderByPubDateDesc(String category);

    /** [카테고리, 기사 수] 목록 */
    @Query("SELECT n.category, COUNT(n) FROM News n GROUP BY n.category")
    List<Object[]> countGroupByCategory();

    long countBySummarizedContentIsNullOrSummarizedContent(String empty);

    List<News> findAllByOrderByIdDesc();
}
