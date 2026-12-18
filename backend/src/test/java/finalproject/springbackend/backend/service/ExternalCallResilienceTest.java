package finalproject.springbackend.backend.service;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.IntFunction;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** 외부 API가 실패하거나 멈췄을 때 재시도·시간 제한이 의도대로 동작하는지 로컬 가짜 서버로 확인한다 */
class ExternalCallResilienceTest {
    private static final String OK_BODY =
            "{\"choices\":[{\"message\":{\"content\":\"요약\"}}]}";

    private HttpServer server;
    private final AtomicInteger calls = new AtomicInteger();

    @BeforeEach
    void setUp() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        // 늦게 답하는 요청이 다음 재시도 요청을 막지 않도록 요청마다 스레드를 쓴다
        server.setExecutor(Executors.newCachedThreadPool());
    }

    @AfterEach
    void tearDown() {
        server.stop(0);
    }

    /** n번째 요청(1부터)에 줄 상태 코드를 정한다. 음수면 그 절댓값(ms)만큼 기다렸다가 200 */
    private PerplexityService perplexity(IntFunction<Integer> statusFor) {
        server.createContext("/chat/completions", ex -> {
            int status = statusFor.apply(calls.incrementAndGet());
            if (status < 0) {
                try { Thread.sleep(-status); } catch (InterruptedException ignored) { }
                status = 200;
            }
            byte[] body = (status == 200 ? OK_BODY : "{}").getBytes(StandardCharsets.UTF_8);
            ex.getResponseHeaders().add("Content-Type", "application/json");
            ex.sendResponseHeaders(status, body.length);
            ex.getResponseBody().write(body);
            ex.close();
        });
        server.start();
        String url = "http://127.0.0.1:" + server.getAddress().getPort();
        return new PerplexityService("test-key", url, "test-model",
                Duration.ofMillis(300), 2, Duration.ofMillis(10));
    }

    @Test
    void retriesServerErrorsThenSucceeds() {
        PerplexityService service = perplexity(n -> n <= 2 ? 503 : 200);
        assertThat(service.analyze("기사")).isEqualTo("요약");
        assertThat(calls.get()).isEqualTo(3);
    }

    @Test
    void givesUpAfterMaxRetriesOnTooManyRequests() {
        PerplexityService service = perplexity(n -> 429);
        assertThatThrownBy(() -> service.analyze("기사"))
                .isInstanceOf(WebClientResponseException.TooManyRequests.class);
        assertThat(calls.get()).isEqualTo(3); // 처음 1번 + 재시도 2번
    }

    @Test
    void doesNotRetryClientErrors() {
        PerplexityService service = perplexity(n -> 401);
        assertThatThrownBy(() -> service.analyze("기사"))
                .isInstanceOf(WebClientResponseException.Unauthorized.class);
        assertThat(calls.get()).isEqualTo(1);
    }

    @Test
    void timesOutSlowResponsesAndRetries() {
        PerplexityService service = perplexity(n -> n == 1 ? -2000 : 200);
        assertThat(service.analyze("기사")).isEqualTo("요약");
        assertThat(calls.get()).isEqualTo(2);
    }

    @Test
    void slowEveryTimeFailsWithTimeout() {
        PerplexityService service = perplexity(n -> -2000);
        long start = System.nanoTime();
        assertThatThrownBy(() -> service.analyze("기사"))
                .hasCauseInstanceOf(TimeoutException.class);
        // 3번 × 0.3초 + 대기 시간 안팎에서 끝난다(멈춰 있지 않는다)
        assertThat(Duration.ofNanos(System.nanoTime() - start)).isLessThan(Duration.ofSeconds(3));
    }

    @Test
    void rssReturnsEmptyWhenServerNeverResponds() throws IOException {
        // 연결은 받지만 아무 응답도 하지 않는 서버
        try (ServerSocket silent = new ServerSocket(0, 1, java.net.InetAddress.getLoopbackAddress())) {
            RssParserService rss = new RssParserService(Duration.ofMillis(300), Duration.ofMillis(300));
            long start = System.nanoTime();
            List<?> news = rss.parse("http://127.0.0.1:" + silent.getLocalPort() + "/rss.xml", "경제");
            assertThat(news).isEmpty();
            assertThat(Duration.ofNanos(System.nanoTime() - start)).isLessThan(Duration.ofSeconds(3));
        }
    }
}
