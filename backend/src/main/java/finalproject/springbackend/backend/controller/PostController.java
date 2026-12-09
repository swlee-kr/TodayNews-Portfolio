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

import finalproject.springbackend.backend.dto.PageResponse;
import finalproject.springbackend.backend.dto.PostDtos;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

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

    /** 게시판 목록. q로 제목·내용·작성자 검색, sort=new|old, page는 0부터. */
    @GetMapping
    public PageResponse<PostDtos.Summary> getPosts(@RequestParam(required = false) String q,
                                                  @RequestParam(defaultValue = "new") String sort,
                                                  @RequestParam(defaultValue = "0") int page,
                                                  @RequestParam(defaultValue = "10") int size) {
        Sort.Direction dir = "old".equals(sort) ? Sort.Direction.ASC : Sort.Direction.DESC;
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50),
                Sort.by(new Sort.Order(dir, "createdAt"), new Sort.Order(dir, "id")));
        String like = NewsController.likePattern(q);
        var rows = like == null ? postRepository.findRows(pageable) : postRepository.searchRows(like, pageable);
        return PageResponse.of(rows, PostDtos.Row::toSummary);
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
            return ResponseEntity.ok(toDetail(saved));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getPost(@PathVariable Long id) {
        return postRepository.findByIdWithAuthor(id)
                .<ResponseEntity<?>>map(p -> ResponseEntity.ok(toDetail(p)))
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

    private static PostDtos.Detail toDetail(Post p) {
        return new PostDtos.Detail(p.getId(), p.getTitle(), p.getContent(),
                new PostDtos.Author(p.getAuthor().getId(), p.getAuthor().getName()), p.getCreatedAt());
    }
}
