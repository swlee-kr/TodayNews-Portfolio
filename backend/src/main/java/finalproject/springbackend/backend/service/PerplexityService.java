package finalproject.springbackend.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientRequestException;
import org.springframework.web.reactive.function.client.WebClientResponseException;
import reactor.util.retry.Retry;

import java.time.Duration;
import java.util.*;
import java.util.concurrent.TimeoutException;

@Service
public class PerplexityService {
    private final WebClient webClient;
    private final String apiKey;
    private final String model;
    private final Duration timeout;
    private final int maxRetries;
    private final Duration backoff;

    public PerplexityService(
            @Value("${perplexity.api.key}") String apiKey,
            @Value("${perplexity.api.url}") String apiUrl,
            @Value("${perplexity.api.model}") String model,
            @Value("${perplexity.api.timeout:30s}") Duration timeout,
            @Value("${perplexity.api.max-retries:2}") int maxRetries,
            @Value("${perplexity.api.backoff:1s}") Duration backoff) {
        this.apiKey = apiKey;
        this.model = model;
        this.timeout = timeout;
        this.maxRetries = maxRetries;
        this.backoff = backoff;
        this.webClient = WebClient.builder()
                .baseUrl(apiUrl)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .build();
    }

    public String analyze(String content) {
        String prompt = """
        다음 뉴스 기사 내용을 바탕으로 지침에 따라서 심층분석 작성
        결과는 부연설명 없이 다음과 같은 JSON 형식으로 출력
        {
          "심층분석": "생성된 심층 분석 내용"
        }
        [심층분석]
        1. 시작은 전체 내용의 핵심 주제를 하나의 후킹 문장으로 만들어서 사람들의 이목을 한 눈에 사로 잡을 수 있게 작성
        2. 본문은 전체 내용에서 사실에 기반한 핵심 내용을 발췌해서 요약해. 각 기사에 나온 특정 장소 및 이름등의 명확한 사실내용을 빠짐없이 작성
        3. 결론은 본문 내용이 일상생활, 주식시장 각각 시사하는바(유리한 주식 특정 종목 명칭)를 전문가 처럼 분석해서 아래 형식으로 2개의 분야로 작성
        일상생활: 내용
        주식시장:내용(추천종목:종목명칭 3개)
        [뉴스 내용]
        """ + content;

        Map<String, Object> body = Map.of(
                "model", model,
                "messages", List.of(Map.of(
                        "role", "user",
                        "content", prompt
                ))
        );

        Map response = webClient.post()
                .uri("/chat/completions")
                .contentType(MediaType.APPLICATION_JSON)
                .bodyValue(body)
                .retrieve()
                .bodyToMono(Map.class)
                // 한 번의 시도가 이 시간을 넘기면 끊는다(응답이 안 오면 수집 전체가 멈추지 않도록)
                .timeout(timeout)
                // 일시적인 실패(429, 5xx, 연결 실패, 시간 초과)만 1초 → 2초 간격으로 다시 보낸다.
                // 400·401처럼 다시 보내도 같은 결과인 오류는 바로 실패시킨다.
                .retryWhen(Retry.backoff(maxRetries, backoff)
                        .filter(PerplexityService::isTransient)
                        .onRetryExhaustedThrow((spec, signal) -> signal.failure()))
                .block();

        // Perplexity 응답 파싱 (모델에 따라 다를 수 있음)
        List choices = (List) response.get("choices");
        Map choice = (Map) choices.get(0);
        Map message = (Map) choice.get("message");
        return (String) message.get("content");
    }

    static boolean isTransient(Throwable e) {
        if (e instanceof WebClientResponseException r) {
            int code = r.getStatusCode().value();
            return code == 429 || code >= 500;
        }
        return e instanceof WebClientRequestException || e instanceof TimeoutException;
    }
}
