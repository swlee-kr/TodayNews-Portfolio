-- 부하 테스트용 시연 데이터 (MariaDB의 seq 엔진 사용)
-- 회원 300명, 뉴스 3,000건, 게시글 2,000건, 댓글 10,000건
-- 비밀번호는 가장 먼저 가입한 회원의 해시를 그대로 쓴다. 먼저 회원가입을 한 번 해 둘 것.
SET @h = (SELECT password FROM users ORDER BY id LIMIT 1);

INSERT INTO users (email, password, name, role, created_at, updated_at)
SELECT CONCAT('load', seq, '@todaynews.example'), @h, CONCAT('투자자', seq), 'USER',
       NOW() - INTERVAL (seq % 30) DAY, NOW()
FROM seq_1_to_300;
SET @u = (SELECT MIN(id) FROM users WHERE email LIKE 'load%');

INSERT INTO news (title, link, source, category, pub_date, raw_content, summarized_content)
SELECT CONCAT('부하 테스트 기사 ', seq, ' — 반도체·환율·금리 동향'),
       CONCAT('https://www.yna.co.kr/view/load-', seq), '연합뉴스',
       ELT(1 + seq % 5, '정치', '경제', '마켓', '산업', '세계'), NOW() - INTERVAL seq * 7 MINUTE,
       REPEAT('기사 원문 본문 문장입니다. 시장 참가자들은 금리와 환율 흐름을 주시하고 있습니다. ', 30),
       CONCAT('[핵심 요약]\n', REPEAT('핵심 내용을 요약한 문장입니다. ', 25),
              '\n[시장 영향]\n', REPEAT('시장에 미치는 영향 분석 문장입니다. ', 20),
              '\n[관련 종목]\n삼성전자, SK하이닉스, 현대차')
FROM seq_1_to_3000;

INSERT INTO posts (title, content, user_id, created_at)
SELECT CONCAT('부하 테스트 게시글 ', seq, ' 종목 토론'), REPEAT('투자 의견을 공유하는 본문입니다. ', 20),
       @u + (seq % 300), NOW() - INTERVAL seq * 11 MINUTE
FROM seq_1_to_2000;
SET @p = (SELECT MIN(id) FROM posts WHERE title LIKE '부하 테스트%');

INSERT INTO comments (content, post_id, user_id, created_at)
SELECT CONCAT('댓글 ', seq, ' 의견 감사합니다.'), @p + (seq % 2000), @u + (seq % 300), NOW() - INTERVAL seq MINUTE
FROM seq_1_to_10000;
