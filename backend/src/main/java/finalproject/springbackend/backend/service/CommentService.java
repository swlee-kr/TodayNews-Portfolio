package finalproject.springbackend.backend.service;

import finalproject.springbackend.backend.entity.Comment;
import finalproject.springbackend.backend.entity.Post;
import finalproject.springbackend.backend.entity.User;
import finalproject.springbackend.backend.repository.CommentRepository;
import finalproject.springbackend.backend.repository.PostRepository;
import finalproject.springbackend.backend.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CommentService {
    private final CommentRepository commentRepo;
    private final PostRepository postRepo;
    private final UserRepository userRepo;

    @Transactional
    public Comment createComment(Long postId, String content, String userEmail) {
        Post post = postRepo.findById(postId)
                .orElseThrow(() -> new java.util.NoSuchElementException("게시글이 존재하지 않습니다."));
        User author = userRepo.findByEmail(userEmail)
                .orElseThrow(() -> new AccessDeniedException("로그인이 필요합니다."));

        return commentRepo.save(Comment.builder()
                .content(content)
                .post(post)
                .author(author)
                .build());
    }

    @Transactional
    public void deleteCommentByIdAndAuthor(Long postId, Long commentId, String email) {
        Comment comment = commentRepo.findById(commentId)
                .filter(c -> c.getPost().getId().equals(postId))
                .orElseThrow(() -> new java.util.NoSuchElementException("댓글이 존재하지 않습니다."));
        if (!comment.getAuthor().getEmail().equals(email)) {
            throw new AccessDeniedException("본인 댓글만 삭제할 수 있습니다.");
        }
        commentRepo.delete(comment);
    }

    public List<Comment> getCommentsByPost(Long postId) {
        return commentRepo.findByPostIdOrderByCreatedAtDesc(postId);
    }
}
