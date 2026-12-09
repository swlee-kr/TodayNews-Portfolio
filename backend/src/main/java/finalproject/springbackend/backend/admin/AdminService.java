package finalproject.springbackend.backend.admin;

import finalproject.springbackend.backend.admin.AdminDtos.*;
import finalproject.springbackend.backend.entity.User;
import finalproject.springbackend.backend.repository.CommentRepository;
import finalproject.springbackend.backend.repository.NewsRepository;
import finalproject.springbackend.backend.repository.PostRepository;
import finalproject.springbackend.backend.repository.UserRepository;
import finalproject.springbackend.backend.service.NewsScheduler;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AdminService {

    static final Set<String> ROLES = Set.of("USER", "ADMIN");

    private final UserRepository userRepo;
    private final PostRepository postRepo;
    private final CommentRepository commentRepo;
    private final NewsRepository newsRepo;
    private final NewsScheduler newsScheduler;

    public Stats stats() {
        Totals totals = new Totals(
                userRepo.count(), userRepo.countByRole("ADMIN"),
                postRepo.count(), commentRepo.count(), newsRepo.count(),
                newsRepo.countByHasSummaryFalse());

        Map<String, Long> byCategory = new LinkedHashMap<>();
        newsRepo.countGroupByCategory().stream()
                .sorted((a, b) -> Long.compare((Long) b[1], (Long) a[1]))
                .forEach(r -> byCategory.put(r[0] == null ? "미분류" : (String) r[0], (Long) r[1]));

        LocalDate today = LocalDate.now();
        LocalDateTime since = today.minusDays(6).atStartOfDay();
        // 행 전체를 읽어 Java에서 묶지 않고, DB에서 날짜별 개수만 받는다
        Map<LocalDate, Long> signups = toDateCountMap(userRepo.countDaily(since));
        Map<LocalDate, Long> posts = toDateCountMap(postRepo.countDaily(since));
        List<DailyCount> days = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            days.add(new DailyCount(d, signups.getOrDefault(d, 0L), posts.getOrDefault(d, 0L)));
        }

        return new Stats(totals, byCategory, days, collectStatus());
    }

    public CollectStatus collectStatus() {
        return new CollectStatus(newsScheduler.isRunning(), newsScheduler.getLastStartedAt(),
                newsScheduler.getLastFinishedAt(), newsScheduler.getLastSavedCount());
    }

    /** 회원별 게시글·댓글 수는 GROUP BY 두 번으로 모아 붙인다(회원 수만큼 쿼리하지 않도록). */
    public List<UserRow> users() {
        Map<Long, Long> postCounts = toCountMap(postRepo.countGroupByAuthor());
        Map<Long, Long> commentCounts = toCountMap(commentRepo.countGroupByAuthor());
        return userRepo.findAllByOrderByCreatedAtDesc().stream()
                .map(u -> new UserRow(u.getId(), u.getEmail(), u.getName(), u.getRole(), u.getCreatedAt(),
                        postCounts.getOrDefault(u.getId(), 0L), commentCounts.getOrDefault(u.getId(), 0L)))
                .toList();
    }

    private static Map<LocalDate, Long> toDateCountMap(List<Object[]> rows) {
        Map<LocalDate, Long> map = new HashMap<>();
        for (Object[] r : rows) {
            LocalDate d = r[0] instanceof java.sql.Date sd ? sd.toLocalDate() : (LocalDate) r[0];
            map.put(d, ((Number) r[1]).longValue());
        }
        return map;
    }

    private static Map<Long, Long> toCountMap(List<Object[]> rows) {
        return rows.stream().collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
    }

    @Transactional
    public UserRow changeRole(Long userId, String role, String actorEmail) {
        if (role == null || !ROLES.contains(role)) {
            throw new IllegalArgumentException("권한은 USER 또는 ADMIN만 가능합니다.");
        }
        User user = userRepo.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("회원을 찾을 수 없습니다."));
        if (user.getEmail().equals(actorEmail) && !"ADMIN".equals(role)) {
            throw new IllegalStateException("자기 자신의 관리자 권한은 해제할 수 없습니다.");
        }
        user.setRole(role);
        return new UserRow(user.getId(), user.getEmail(), user.getName(), user.getRole(), user.getCreatedAt(),
                postRepo.countByAuthorId(user.getId()), commentRepo.countByAuthorId(user.getId()));
    }

    public List<PostRow> posts() {
        Map<Long, Long> commentCounts = commentRepo.countGroupByPost().stream()
                .collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
        return postRepo.findAllWithAuthor().stream()
                .map(p -> new PostRow(p.getId(), p.getTitle(), p.getAuthor().getName(), p.getCreatedAt(),
                        commentCounts.getOrDefault(p.getId(), 0L)))
                .toList();
    }

    /** 게시글과 달린 댓글을 함께 지운다. */
    @Transactional
    public void deletePost(Long postId) {
        if (!postRepo.existsById(postId)) {
            throw new NoSuchElementException("게시글을 찾을 수 없습니다.");
        }
        commentRepo.deleteByPostId(postId);
        postRepo.deleteById(postId);
    }

    @Transactional
    public void deleteComment(Long commentId) {
        if (!commentRepo.existsById(commentId)) {
            throw new NoSuchElementException("댓글을 찾을 수 없습니다.");
        }
        commentRepo.deleteById(commentId);
    }

    public List<NewsRow> news() {
        return newsRepo.findAllByOrderByIdDesc().stream()
                .map(n -> new NewsRow(n.getId(), n.getTitle(), n.getCategory(), n.getSource(), n.getPubDate(),
                        n.getLink(), n.getSummarizedContent() != null && !n.getSummarizedContent().isBlank()))
                .toList();
    }

    @Transactional
    public void deleteNews(Long newsId) {
        if (!newsRepo.existsById(newsId)) {
            throw new NoSuchElementException("뉴스를 찾을 수 없습니다.");
        }
        newsRepo.deleteById(newsId);
    }

    public boolean startCollect() {
        return newsScheduler.startAsync();
    }
}
