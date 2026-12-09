package finalproject.springbackend.backend.entity;

import jakarta.persistence.*;
import jakarta.persistence.Id;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Entity
@Table(name = "news", indexes = {
        @Index(name = "idx_news_pub_date", columnList = "pubDate, id"),
        @Index(name = "idx_news_category_pub_date", columnList = "category, pubDate"),
        @Index(name = "uk_news_link", columnList = "link", unique = true),
        @Index(name = "idx_news_has_summary", columnList = "has_summary")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class News {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;
    private String link;
    private String source;
    private String category;
    private Date pubDate;

    @Column(columnDefinition = "TEXT")
    private String rawContent;

    @Column(columnDefinition = "TEXT")
    private String summarizedContent;

    /**
     * 요약 여부. TEXT 컬럼은 그대로 인덱스를 걸 수 없어 DB가 계산하는 가상 컬럼을 두고 인덱스를 건다.
     * 애플리케이션은 쓰지 않고 읽기만 한다.
     */
    @Column(name = "has_summary", insertable = false, updatable = false,
            columnDefinition = "TINYINT(1) AS (summarized_content IS NOT NULL AND summarized_content <> '') VIRTUAL")
    private Boolean hasSummary;
}
