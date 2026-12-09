package finalproject.springbackend.backend.repository;

import finalproject.springbackend.backend.entity.Comment;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {
    @EntityGraph(attributePaths = {"author", "post"})
    List<Comment> findByPostIdOrderByCreatedAtDesc(Long postId);

    @Modifying
    @Query("DELETE FROM Comment c WHERE c.post.id = :postId")
    void deleteByPostId(@Param("postId") Long postId);

    /** [postId, 댓글 수] 목록 */
    @Query("SELECT c.post.id, COUNT(c) FROM Comment c GROUP BY c.post.id")
    List<Object[]> countGroupByPost();

    long countByAuthorId(Long authorId);

    /** [작성자 id, 댓글 수] */
    @Query("SELECT c.author.id, COUNT(c) FROM Comment c GROUP BY c.author.id")
    List<Object[]> countGroupByAuthor();
}