package finalproject.springbackend.backend.controller;

import finalproject.springbackend.backend.entity.Post;
import finalproject.springbackend.backend.entity.User;
import finalproject.springbackend.backend.monitoring.AppMetrics;
import finalproject.springbackend.backend.repository.PostRepository;
import finalproject.springbackend.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import finalproject.springbackend.backend.security.JwtUtil;
import finalproject.springbackend.backend.service.PostService;

import java.util.Map;

@RestController
@RequestMapping("/api/posts")
@RequiredArgsConstructor
public class PostController {

    private final PostRepository postRepository;
    private final UserRepository userRepository;
    private final JwtUtil jwtUtil;
    private final PostService postService;
    private final AppMetrics metrics;

    @GetMapping
    public ResponseEntity<?> getAllPosts() {
        return ResponseEntity.ok(postRepository.findAllWithAuthor());
    }

    @PostMapping
    public ResponseEntity<?> createPost(@RequestBody Map<String, Object> request) {
        try {
            String title = (String) request.get("title");
            String content = (String) request.get("content");
            Long authorId = Long.parseLong(request.get("authorId").toString());

            User author = userRepository.findById(authorId)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Post post = Post.builder()
                    .title(title)
                    .content(content)
                    .author(author)
                    .build();

            Post saved = postRepository.save(post);
            metrics.postCreated();
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getPost(@PathVariable Long id) {
        return postRepository.findByIdWithAuthor(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletePost(
            @PathVariable Long id,
            @RequestHeader("Authorization") String token
    ) {
        String email = jwtUtil.getEmailFromToken(token.replace("Bearer ", ""));
        postService.deletePostByIdAndAuthor(id, email);
        return ResponseEntity.ok().build();
    }
}