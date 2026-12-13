package finalproject.springbackend.backend.security;

import java.time.Duration;

/**
 * 로그인 실패 횟수 제한. 같은 IP에서 정해진 시간 안에 실패가 많으면 잠시 로그인을 막는다.
 *
 * 성공해도 실패 기록을 지우지 않는다. 지우면 공격자가 자기 계정으로 한 번씩 로그인해 기록을 초기화할 수 있다.
 * 계정(이메일) 기준으로는 막지 않는다. 그러면 남의 계정을 일부러 틀려서 잠글 수 있기 때문이다.
 *
 * 저장소는 auth.login.store로 고른다: memory(서버 한 대) 또는 redis(여러 대가 같은 기록을 공유).
 */
public interface LoginRateLimiter {

    /** 막혀 있으면 다시 시도할 수 있을 때까지 남은 시간, 아니면 Duration.ZERO */
    Duration retryAfter(String key);

    void recordFailure(String key);
}
