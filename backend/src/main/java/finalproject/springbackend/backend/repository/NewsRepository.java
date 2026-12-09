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


    List<News> findAllByOrderByIdDesc();

    /*
     * 목록 조회는 원문 컬럼을 읽지 않도록 필요한 필드만 생성자로 가져온다.
     * 검색어가 없을 때 COUNT에 "(:q IS NULL OR ... LIKE ...)" 조건이 남으면 옵티마이저가
     * TEXT 컬럼까지 테이블 전체를 읽는다(3.5ms). 조건별로 쿼리를 나눠 COUNT가
     * 인덱스만 읽도록 했다(0.2~0.3ms).
     */
    String NEWS_ITEM = "SELECT new finalproject.springbackend.backend.dto.NewsItem("
            + "n.id, n.title, n.link, n.source, n.category, n.pubDate, n.summarizedContent) FROM News n";

    @Query(value = NEWS_ITEM, countQuery = "SELECT COUNT(n) FROM News n")
    Page<NewsItem> findItems(Pageable pageable);

    @Query(value = NEWS_ITEM + " WHERE n.category = :category",
            countQuery = "SELECT COUNT(n) FROM News n WHERE n.category = :category")
    Page<NewsItem> findItemsByCategory(@Param("category") String category, Pageable pageable);

    /** 검색어가 있을 때만. LIKE '%q%'는 B-tree 인덱스를 못 쓰므로 범위를 분류로 먼저 좁힌다. */
    @Query(value = NEWS_ITEM + """
             WHERE (:category IS NULL OR n.category = :category)
               AND (LOWER(n.title) LIKE :q OR LOWER(n.summarizedContent) LIKE :q)
            """,
            countQuery = """
            SELECT COUNT(n) FROM News n
            WHERE (:category IS NULL OR n.category = :category)
              AND (LOWER(n.title) LIKE :q OR LOWER(n.summarizedContent) LIKE :q)
            """)
    Page<NewsItem> searchItems(@Param("category") String category, @Param("q") String q, Pageable pageable);

    /** 요약이 없는 뉴스 수. has_summary 가상 컬럼 인덱스로 센다. */
    long countByHasSummaryFalse();
}
