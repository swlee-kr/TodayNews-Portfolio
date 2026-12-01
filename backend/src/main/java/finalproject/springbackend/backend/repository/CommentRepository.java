package finalproject.springbackend.backend.repository;

import finalproject.springbackend.backend.entity.Comment;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CommentRepository extends JpaRepository<Comment, Long> {
    @EntityGraph(attributePaths = {"author", "post"})
    List<Comment> findByPostIdOrderByCreatedAtDesc(Long postId);
}