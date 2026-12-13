package finalproject.springbackend.backend.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.List;

/**
 * Redis에 실패 기록을 두는 로그인 제한(auth.login.store=redis). 서버를 여러 대 띄워도 모두 같은 횟수를 본다.
 *
 * 키 login:fail:<IP>에 실패 수를 세고, 첫 실패 때 window 만큼 만료를 건다(고정 윈도).
 * 숫자 증가와 만료 설정은 Lua 스크립트 하나로 묶어, 그 사이에 서버가 죽어 만료 없는 키가 남는 일을 막는다.
 * 키가 저절로 만료되므로 따로 정리할 필요가 없다.
 *
 * Redis에 연결할 수 없으면 로그인을 막지 않고 통과시킨다(가용성 우선). 오류는 로그로 남긴다.
 */
@Component
@ConditionalOnProperty(name = "auth.login.store", havingValue = "redis")
public class RedisLoginRateLimiter implements LoginRateLimiter {
    private static final Logger log = LoggerFactory.getLogger(RedisLoginRateLimiter.class);
    private static final String PREFIX = "login:fail:";

    private static final DefaultRedisScript<Long> INCR_WITH_TTL = new DefaultRedisScript<>("""
            local n = redis.call('INCR', KEYS[1])
            if n == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
            return n
            """, Long.class);

    private final StringRedisTemplate redis;
    private final int maxFailures;
    private final Duration window;

    public RedisLoginRateLimiter(StringRedisTemplate redis,
                                 @Value("${auth.login.max-failures:10}") int maxFailures,
                                 @Value("${auth.login.window-minutes:15}") long windowMinutes) {
        this.redis = redis;
        this.maxFailures = maxFailures;
        this.window = Duration.ofMinutes(windowMinutes);
    }

    @Override
    public Duration retryAfter(String key) {
        try {
            String count = redis.opsForValue().get(PREFIX + key);
            if (count == null || Long.parseLong(count) < maxFailures) return Duration.ZERO;
            Long ttl = redis.getExpire(PREFIX + key, java.util.concurrent.TimeUnit.MILLISECONDS);
            return ttl == null || ttl <= 0 ? Duration.ZERO : Duration.ofMillis(ttl);
        } catch (RuntimeException e) {
            log.warn("로그인 제한 조회 실패(Redis). 이번 요청은 통과시킴: {}", e.getMessage());
            return Duration.ZERO;
        }
    }

    @Override
    public void recordFailure(String key) {
        try {
            redis.execute(INCR_WITH_TTL, List.of(PREFIX + key), String.valueOf(window.toMillis()));
        } catch (RuntimeException e) {
            log.warn("로그인 실패 기록 실패(Redis): {}", e.getMessage());
        }
    }
}
