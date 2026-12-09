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
    List<User> findByCreatedAtAfter(LocalDateTime since);
    List<User> findAllByOrderByCreatedAtDesc();
    long countByRole(String role);
}
