package finalproject.springbackend.backend.repository;

import finalproject.springbackend.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;


// UserRepository.java
public interface UserRepository extends JpaRepository<User, Long> {
    boolean existsByEmail(String email);
    boolean existsByName(String name);
    Optional<User> findByEmail(String email);
    List<User> findAllByOrderByCreatedAtDesc();
    long countByRole(String role);

    /** [날짜, 가입자 수] since 이후 */
    @org.springframework.data.jpa.repository.Query(
            value = "SELECT DATE(created_at), COUNT(*) FROM users WHERE created_at >= :since GROUP BY DATE(created_at)",
            nativeQuery = true)
    List<Object[]> countDaily(@org.springframework.data.repository.query.Param("since") LocalDateTime since);
}
