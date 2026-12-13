package finalproject.springbackend.backend.security;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.junit.jupiter.api.Assertions.*;

class InMemoryLoginRateLimiterTest {

    /** 테스트에서 시간을 직접 움직이는 시계 */
    static class MutableClock extends Clock {
        Instant now = Instant.parse("2026-01-01T00:00:00Z");
        @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
        void advance(Duration d) { now = now.plus(d); }
    }

    @Test
    void blocksAfterMaxFailuresAndReleasesAfterWindow() {
        MutableClock clock = new MutableClock();
        InMemoryLoginRateLimiter limiter = new InMemoryLoginRateLimiter(3, Duration.ofMinutes(15), clock);

        for (int i = 0; i < 3; i++) {
            assertTrue(limiter.retryAfter("1.2.3.4").isZero());
            limiter.recordFailure("1.2.3.4");
            clock.advance(Duration.ofMinutes(1));
        }
        // 첫 실패(0분)가 15분에 빠지므로 지금(3분)부터 12분 남음
        assertEquals(Duration.ofMinutes(12), limiter.retryAfter("1.2.3.4"));
        // 다른 IP는 영향 없음
        assertTrue(limiter.retryAfter("5.6.7.8").isZero());

        clock.advance(Duration.ofMinutes(12));
        assertTrue(limiter.retryAfter("1.2.3.4").isZero());
    }

    @Test
    void evictsExpiredEntries() {
        MutableClock clock = new MutableClock();
        InMemoryLoginRateLimiter limiter = new InMemoryLoginRateLimiter(3, Duration.ofMinutes(15), clock);
        limiter.recordFailure("1.2.3.4");
        clock.advance(Duration.ofMinutes(16));
        limiter.evictExpired();
        assertTrue(limiter.retryAfter("1.2.3.4").isZero());
    }
}
