package finalproject.springbackend.backend.repository;

import finalproject.springbackend.backend.entity.News;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.repository.query.Param;
import finalproject.springbackend.backend.dto.NewsItem;
import java.util.List;


public interface NewsRepository extends JpaRepository<News, Long> {


    boolean existsByLink(String link);
    List<News> findByCategoryOrderByPubDateDesc(String category);

    /** [카테고리, 기사 수] 목록 */
    @Query("SELECT n.category, COUNT(n) FROM News n GROUP BY n.category")
    List<Object[]> countGroupByCategory();

    long countBySummarizedContentIsNullOrSummarizedContent(String empty);

    List<News> findAllByOrderByIdDesc();

    /** 목록 조회: 원문 컬럼을 읽지 않도록 필요한 필드만 생성자로 가져온다. */
    @Query(value = """
            SELECT new finalproject.springbackend.backend.dto.NewsItem(
                n.id, n.title, n.link, n.source, n.category, n.pubDate, n.summarizedContent)
            FROM News n
            WHERE (:category IS NULL OR n.category = :category)
              AND (:q IS NULL OR LOWER(n.title) LIKE :q OR LOWER(n.summarizedContent) LIKE :q)
            """,
            countQuery = """
            SELECT COUNT(n) FROM News n
            WHERE (:category IS NULL OR n.category = :category)
              AND (:q IS NULL OR LOWER(n.title) LIKE :q OR LOWER(n.summarizedContent) LIKE :q)
            """)
    Page<NewsItem> search(@Param("category") String category, @Param("q") String q, Pageable pageable);
}
