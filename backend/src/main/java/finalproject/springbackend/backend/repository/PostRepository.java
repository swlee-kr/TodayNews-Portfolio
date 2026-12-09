package finalproject.springbackend.backend.repository;

import finalproject.springbackend.backend.entity.Post;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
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
}
