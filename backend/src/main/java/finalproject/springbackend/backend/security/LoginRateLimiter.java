package finalproject.springbackend.backend.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 로그인 실패 횟수 제한. 같은 IP에서 window 안에 maxFailures번 실패하면 window가 지날 때까지 로그인을 막는다.
 *
 * 성공해도 실패 기록을 지우지 않는다. 지우면 공격자가 자기 계정으로 한 번씩 로그인해 기록을 초기화할 수 있다.
 * 계정(이메일) 기준으로는 막지 않는다. 그러면 남의 계정을 일부러 틀려서 잠글 수 있기 때문이다.
 *
 * 기록은 서버 메모리에만 있다. 서버를 여러 대 띄우면 Redis 같은 공용 저장소로 옮겨야 한다.
 */
@Component
public class LoginRateLimiter {

    private final int maxFailures;
    private final Duration window;
    private final Clock clock;
    private final ConcurrentHashMap<String, Deque<Long>> failures = new ConcurrentHashMap<>();

    @Autowired
    public LoginRateLimiter(@Value("${auth.login.max-failures:10}") int maxFailures,
                            @Value("${auth.login.window-minutes:15}") long windowMinutes) {
        this(maxFailures, Duration.ofMinutes(windowMinutes), Clock.systemUTC());
    }

    LoginRateLimiter(int maxFailures, Duration window, Clock clock) {
        this.maxFailures = maxFailures;
        this.window = window;
        this.clock = clock;
    }

    /** 막혀 있으면 다시 시도할 수 있을 때까지 남은 시간, 아니면 Duration.ZERO */
    public Duration retryAfter(String key) {
        Deque<Long> q = failures.get(key);
        if (q == null) return Duration.ZERO;
        synchronized (q) {
            long now = clock.millis();
            prune(q, now);
            if (q.size() < maxFailures) return Duration.ZERO;
            // 가장 오래된 실패가 창 밖으로 나가는 시점
            return Duration.ofMillis(q.peekFirst() + window.toMillis() - now);
        }
    }

    public void recordFailure(String key) {
        Deque<Long> q = failures.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (q) {
            long now = clock.millis();
            prune(q, now);
            q.addLast(now);
            // 막힌 뒤의 시도는 기록하지 않아도 되므로 상한을 둔다
            while (q.size() > maxFailures) q.pollFirst();
        }
    }

    private void prune(Deque<Long> q, long now) {
        long cutoff = now - window.toMillis();
        while (!q.isEmpty() && q.peekFirst() <= cutoff) q.pollFirst();
    }

    /** 오래된 기록을 지워 메모리가 계속 늘지 않게 한다 */
    @Scheduled(fixedDelay = 60_000)
    public void evictExpired() {
        long now = clock.millis();
        failures.entrySet().removeIf(e -> {
            synchronized (e.getValue()) {
                prune(e.getValue(), now);
                return e.getValue().isEmpty();
            }
        });
    }
}
