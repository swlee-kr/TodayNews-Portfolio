package finalproject.springbackend.backend.admin;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/** 관리자 API 응답 모양. 비밀번호 같은 내부 필드는 내보내지 않는다. */
public final class AdminDtos {
    private AdminDtos() {}

    public record Totals(long users, long admins, long posts, long comments, long news, long newsWithoutSummary) {}

    public record DailyCount(LocalDate date, long signups, long posts) {}

    public record CollectStatus(boolean running, LocalDateTime lastStartedAt,
                                LocalDateTime lastFinishedAt, int lastSavedCount) {}

    public record Stats(Totals totals, Map<String, Long> newsByCategory,
                        List<DailyCount> last7Days, CollectStatus collect) {}

    public record UserRow(Long id, String email, String name, String role,
                          LocalDateTime createdAt, long postCount, long commentCount) {}

    public record PostRow(Long id, String title, String authorName,
                          LocalDateTime createdAt, long commentCount) {}

    public record NewsRow(Long id, String title, String category, String source,
                          java.util.Date pubDate, String link, boolean summarized) {}

    public record RoleChange(String role) {}
}
