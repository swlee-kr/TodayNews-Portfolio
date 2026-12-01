package finalproject.springbackend.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import java.util.*;

@Service
public class PerplexityService {
    private final WebClient webClient;
    private final String apiKey;
    private final String model;

    public PerplexityService(
            @Value("${perplexity.api.key}") String apiKey,
            @Value("${perplexity.api.url}") String apiUrl,
            @Value("${perplexity.api.model}") String model) {
        this.apiKey = apiKey;
        this.model = model;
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
                .block();

        // Perplexity 응답 파싱 (모델에 따라 다를 수 있음)
        List choices = (List) response.get("choices");
        Map choice = (Map) choices.get(0);
        Map message = (Map) choice.get("message");
        return (String) message.get("content");
    }
}
