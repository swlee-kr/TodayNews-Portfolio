package finalproject.springbackend.backend.dto;

import java.time.LocalDateTime;

/** 게시글 응답. 작성자는 id와 이름만 내보낸다(이메일·비밀번호 해시 노출 방지). */
public final class PostDtos {
    private PostDtos() {}

    public record Author(Long id, String name) {}

    /** 목록용: 본문 대신 앞부분 미리보기와 댓글 수 */
    public record Summary(Long id, String title, String preview, Author author,
                          LocalDateTime createdAt, long commentCount) {}

    public record Detail(Long id, String title, String content, Author author, LocalDateTime createdAt) {}

    /** JPQL 생성자 조회용 평면 행 */
    public record Row(Long id, String title, String preview, Long authorId, String authorName,
                      LocalDateTime createdAt, Long commentCount) {
        public Summary toSummary() {
            return new Summary(id, title, preview, new Author(authorId, authorName), createdAt,
                    commentCount == null ? 0 : commentCount);
        }
    }
}
