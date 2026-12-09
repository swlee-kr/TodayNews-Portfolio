package finalproject.springbackend.backend.admin;

import finalproject.springbackend.backend.admin.AdminDtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

/** /api/admin/** 는 SecurityConfig에서 ADMIN 권한으로 막혀 있다. */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/stats")
    public Stats stats() {
        return adminService.stats();
    }

    @GetMapping("/users")
    public List<UserRow> users() {
        return adminService.users();
    }

    @PatchMapping("/users/{id}/role")
    public UserRow changeRole(@PathVariable Long id, @RequestBody RoleChange body, Authentication auth) {
        return adminService.changeRole(id, body.role(), auth.getName());
    }

    @GetMapping("/posts")
    public List<PostRow> posts() {
        return adminService.posts();
    }

    @DeleteMapping("/posts/{id}")
    public ResponseEntity<Void> deletePost(@PathVariable Long id) {
        adminService.deletePost(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/comments/{id}")
    public ResponseEntity<Void> deleteComment(@PathVariable Long id) {
        adminService.deleteComment(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/news")
    public List<NewsRow> news() {
        return adminService.news();
    }

    @DeleteMapping("/news/{id}")
    public ResponseEntity<Void> deleteNews(@PathVariable Long id) {
        adminService.deleteNews(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/news/collect")
    public ResponseEntity<CollectStatus> collect() {
        boolean started = adminService.startCollect();
        return ResponseEntity.status(started ? HttpStatus.ACCEPTED : HttpStatus.CONFLICT)
                .body(adminService.collectStatus());
    }

    @GetMapping("/news/collect")
    public CollectStatus collectStatus() {
        return adminService.collectStatus();
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, String>> notFound(NoSuchElementException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", e.getMessage()));
    }

    @ExceptionHandler({IllegalArgumentException.class, IllegalStateException.class})
    public ResponseEntity<Map<String, String>> badRequest(RuntimeException e) {
        return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
    }
}
