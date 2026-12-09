package finalproject.springbackend.backend.dto;

import org.springframework.data.domain.Page;

import java.util.List;
import java.util.function.Function;

/** 목록 API 공통 페이지 응답. page는 0부터 시작한다. */
public record PageResponse<T>(List<T> items, long total, int page, int size, int totalPages, boolean hasNext) {
    public static <S, T> PageResponse<T> of(Page<S> page, Function<S, T> mapper) {
        return new PageResponse<>(page.getContent().stream().map(mapper).toList(), page.getTotalElements(),
                page.getNumber(), page.getSize(), page.getTotalPages(), page.hasNext());
    }
}
