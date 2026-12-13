package finalproject.springbackend.backend.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 서버 메모리에 실패 기록을 두는 로그인 제한(기본값, auth.login.store=memory).
 * 최근 window 안의 실패를 세는 슬라이딩 윈도 방식이다. 서버가 한 대일 때 쓴다.
 * 여러 대면 서버마다 따로 세므로 RedisLoginRateLimiter를 쓴다.
 */
@Component
@ConditionalOnProperty(name = "auth.login.store", havingValue = "memory", matchIfMissing = true)
public class InMemoryLoginRateLimiter implements LoginRateLimiter {

    private final int maxFailures;
    private final Duration window;
    private final Clock clock;
    private final ConcurrentHashMap<String, Deque<Long>> failures = new ConcurrentHashMap<>();

    @Autowired
    public InMemoryLoginRateLimiter(@Value("${auth.login.max-failures:10}") int maxFailures,
                            @Value("${auth.login.window-minutes:15}") long windowMinutes) {
        this(maxFailures, Duration.ofMinutes(windowMinutes), Clock.systemUTC());
    }

    InMemoryLoginRateLimiter(int maxFailures, Duration window, Clock clock) {
        this.maxFailures = maxFailures;
        this.window = window;
        this.clock = clock;
    }

    @Override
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

    @Override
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
