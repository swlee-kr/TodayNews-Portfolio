package finalproject.springbackend.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 글 작성 요청. 작성자는 본문이 아니라 로그인 토큰에서 정한다. */
public record PostRequest(
        @NotBlank(message = "제목을 입력해주세요.")
        @Size(max = 100, message = "제목은 100자 이하로 입력해주세요.")
        String title,

        @NotBlank(message = "내용을 입력해주세요.")
        @Size(max = 10000, message = "내용은 10,000자 이하로 입력해주세요.")
        String content) {
}
