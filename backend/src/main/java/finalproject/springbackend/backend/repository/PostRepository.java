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

    List<Post> findByCreatedAtAfter(LocalDateTime since);

    long countByAuthorId(Long authorId);

    /** 게시판 목록: 미리보기·작성자 이름·댓글 수를 한 번의 쿼리로 가져온다. */
    @Query(value = """
            SELECT new finalproject.springbackend.backend.dto.PostDtos$Row(
                p.id, p.title, SUBSTRING(p.content, 1, 140), a.id, a.name, p.createdAt,
                (SELECT COUNT(c) FROM Comment c WHERE c.post = p))
            FROM Post p JOIN p.author a
            WHERE (:q IS NULL OR LOWER(p.title) LIKE :q OR LOWER(p.content) LIKE :q OR LOWER(a.name) LIKE :q)
            """,
            countQuery = """
            SELECT COUNT(p) FROM Post p JOIN p.author a
            WHERE (:q IS NULL OR LOWER(p.title) LIKE :q OR LOWER(p.content) LIKE :q OR LOWER(a.name) LIKE :q)
            """)
    Page<PostDtos.Row> search(@Param("q") String q, Pageable pageable);

    /** [작성자 id, 게시글 수] */
    @Query("SELECT p.author.id, COUNT(p) FROM Post p GROUP BY p.author.id")
    List<Object[]> countGroupByAuthor();
}
