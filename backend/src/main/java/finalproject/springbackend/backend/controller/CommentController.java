package finalproject.springbackend.backend.controller;

import finalproject.springbackend.backend.dto.CommentRequest;
import finalproject.springbackend.backend.dto.CommentResponse;
import finalproject.springbackend.backend.entity.Comment;
import finalproject.springbackend.backend.monitoring.AppMetrics;
import finalproject.springbackend.backend.security.JwtUtil;
import finalproject.springbackend.backend.service.CommentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/posts/{postId}/comments")
@RequiredArgsConstructor
public class CommentController {
    private final CommentService commentService;
    private final JwtUtil jwtUtil;
    private final AppMetrics metrics;


    @PostMapping
    public ResponseEntity<CommentResponse> createComment(
            @PathVariable Long postId,
            @RequestBody CommentRequest request,
            @RequestHeader("Authorization") String token
    ) {
        String email = jwtUtil.getEmailFromToken(token.replace("Bearer ", ""));
        Comment comment = commentService.createComment(postId, request.getContent(), email);
        metrics.commentCreated();
        CommentResponse response = new CommentResponse(
                comment.getId(),
                comment.getContent(),
                comment.getAuthor().getName(),
                comment.getCreatedAt()
        );
        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<List<CommentResponse>> getComments(@PathVariable Long postId) {
        List<Comment> comments = commentService.getCommentsByPost(postId);
        List<CommentResponse> response = comments.stream()
                .map(c -> new CommentResponse(
                        c.getId(),
                        c.getContent(),
                        c.getAuthor().getName(),
                        c.getCreatedAt()
                ))
                .toList();
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{commentId}")
    public ResponseEntity<?> deleteComment(
            @PathVariable Long postId,
            @PathVariable Long commentId,
            @RequestHeader("Authorization") String token
    ) {
        String email = jwtUtil.getEmailFromToken(token.replace("Bearer ", ""));
        commentService.deleteCommentByIdAndAuthor(commentId, email);
        return ResponseEntity.ok().build();
    }
}
