package finalproject.springbackend.backend.admin;

import finalproject.springbackend.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;

/**
 * ADMIN_EMAILS 환경변수(쉼표 구분)에 적힌 가입 회원을 시작할 때 ADMIN으로 올린다.
 * 첫 관리자를 DB에 직접 손대지 않고 만들기 위한 장치.
 */
@Component
public class AdminInitializer implements ApplicationRunner {
    private static final Logger logger = LoggerFactory.getLogger(AdminInitializer.class);

    private final UserRepository userRepository;
    private final String adminEmails;

    public AdminInitializer(UserRepository userRepository, @Value("${admin.emails:}") String adminEmails) {
        this.userRepository = userRepository;
        this.adminEmails = adminEmails;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Arrays.stream(adminEmails.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .forEach(email -> userRepository.findByEmail(email).ifPresentOrElse(user -> {
                    if (!"ADMIN".equals(user.getRole())) {
                        user.setRole("ADMIN");
                        userRepository.save(user);
                        logger.info("관리자 권한 부여: user id {}", user.getId());
                    }
                }, () -> logger.warn("ADMIN_EMAILS에 있는 계정이 아직 가입되지 않았습니다.")));
    }
}
