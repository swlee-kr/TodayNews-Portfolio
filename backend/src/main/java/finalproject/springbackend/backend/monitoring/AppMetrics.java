package finalproject.springbackend.backend.monitoring;

import finalproject.springbackend.backend.repository.CommentRepository;
import finalproject.springbackend.backend.repository.NewsRepository;
import finalproject.springbackend.backend.repository.PostRepository;
import finalproject.springbackend.backend.repository.UserRepository;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import org.springframework.stereotype.Component;

/**
 * 서비스 지표. /actuator/prometheus 로 노출되고 Grafana 대시보드가 이 이름을 그대로 쓴다.
 * - todaynews_auth_login_total{result=success|failure}
 * - todaynews_auth_register_total
 * - todaynews_posts_created_total, todaynews_comments_created_total
 * - todaynews_news_collected_total, todaynews_news_collect_failures_total
 * - todaynews_ai_summary_seconds (Perplexity 요약 호출 시간)
 * - todaynews_users / todaynews_posts / todaynews_comments / todaynews_news (현재 건수)
 */
@Component
public class AppMetrics {

    private final Counter loginSuccess;
    private final Counter loginFailure;
    private final Counter loginBlocked;
    private final Counter registered;
    private final Counter postCreated;
    private final Counter commentCreated;
    private final Counter newsCollected;
    private final Counter newsCollectFailed;
    private final Timer aiSummary;

    public AppMetrics(MeterRegistry registry,
                      UserRepository users, PostRepository posts,
                      CommentRepository comments, NewsRepository news) {
        loginSuccess = Counter.builder("todaynews.auth.login").tag("result", "success")
                .description("로그인 시도").register(registry);
        loginFailure = Counter.builder("todaynews.auth.login").tag("result", "failure")
                .description("로그인 시도").register(registry);
        loginBlocked = Counter.builder("todaynews.auth.login").tag("result", "blocked")
                .description("로그인 시도").register(registry);
        registered = Counter.builder("todaynews.auth.register").description("회원가입").register(registry);
        postCreated = Counter.builder("todaynews.posts.created").description("작성된 게시글").register(registry);
        commentCreated = Counter.builder("todaynews.comments.created").description("작성된 댓글").register(registry);
        newsCollected = Counter.builder("todaynews.news.collected").description("새로 저장된 뉴스").register(registry);
        newsCollectFailed = Counter.builder("todaynews.news.collect.failures").description("뉴스 처리 실패").register(registry);
        aiSummary = Timer.builder("todaynews.ai.summary").description("AI 요약 API 호출 시간")
                .publishPercentileHistogram().register(registry);

        Gauge.builder("todaynews.users", users, UserRepository::count).description("전체 회원 수").register(registry);
        Gauge.builder("todaynews.posts", posts, PostRepository::count).description("전체 게시글 수").register(registry);
        Gauge.builder("todaynews.comments", comments, CommentRepository::count).description("전체 댓글 수").register(registry);
        Gauge.builder("todaynews.news", news, NewsRepository::count).description("저장된 뉴스 수").register(registry);
    }

    public void loginSucceeded() { loginSuccess.increment(); }
    public void loginFailed() { loginFailure.increment(); }
    public void loginBlocked() { loginBlocked.increment(); }
    public void userRegistered() { registered.increment(); }
    public void postCreated() { postCreated.increment(); }
    public void commentCreated() { commentCreated.increment(); }
    public void newsCollected() { newsCollected.increment(); }
    public void newsCollectFailed() { newsCollectFailed.increment(); }
    public Timer aiSummaryTimer() { return aiSummary; }
}
