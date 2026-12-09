package finalproject.springbackend.backend.repository;

import finalproject.springbackend.backend.entity.Post;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import finalproject.springbackend.backend.dto.PostDtos;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PostRepository extends JpaRepository<Post, Long> {
    List<Post> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = "author")
    @Query("SELECT p FROM Post p ORDER BY p.createdAt DESC")
    List<Post> findAllWithAuthor();

    @EntityGraph(attributePaths = "author")
    @Query("SELECT p FROM Post p WHERE p.id = :id")
    Optional<Post> findByIdWithAuthor(Long id);


    long countByAuthorId(Long authorId);

    /** 게시판 목록: 미리보기·작성자 이름·댓글 수를 한 번의 쿼리로 가져온다. */
    String POST_ROW = "SELECT new finalproject.springbackend.backend.dto.PostDtos$Row("
            + "p.id, p.title, SUBSTRING(p.content, 1, 140), a.id, a.name, p.createdAt, "
            + "(SELECT COUNT(c) FROM Comment c WHERE c.post = p)) FROM Post p JOIN p.author a";

    /** 검색어가 없으면 COUNT는 JOIN·LIKE 없이 인덱스만 센다. */
    @Query(value = POST_ROW, countQuery = "SELECT COUNT(p) FROM Post p")
    Page<PostDtos.Row> findRows(Pageable pageable);

    @Query(value = POST_ROW + """
             WHERE LOWER(p.title) LIKE :q OR LOWER(p.content) LIKE :q OR LOWER(a.name) LIKE :q
            """,
            countQuery = """
            SELECT COUNT(p) FROM Post p JOIN p.author a
            WHERE LOWER(p.title) LIKE :q OR LOWER(p.content) LIKE :q OR LOWER(a.name) LIKE :q
            """)
    Page<PostDtos.Row> searchRows(@Param("q") String q, Pageable pageable);

    /** [날짜, 게시글 수] since 이후. idx_posts_created_at 범위 검색으로 본문을 읽지 않는다. */
    @Query(value = "SELECT DATE(created_at), COUNT(*) FROM posts WHERE created_at >= :since GROUP BY DATE(created_at)",
            nativeQuery = true)
    List<Object[]> countDaily(@Param("since") LocalDateTime since);

    /** [작성자 id, 게시글 수] */
    @Query("SELECT p.author.id, COUNT(p) FROM Post p GROUP BY p.author.id")
    List<Object[]> countGroupByAuthor();
}
