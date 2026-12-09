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
        @Index(name = "uk_news_link", columnList = "link", unique = true)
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
}
