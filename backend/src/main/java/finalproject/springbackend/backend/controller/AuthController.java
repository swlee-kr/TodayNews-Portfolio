package finalproject.springbackend.backend.controller;

import finalproject.springbackend.backend.dto.LoginRequest;
import finalproject.springbackend.backend.dto.RegisterRequest;
import finalproject.springbackend.backend.dto.UserDTO;
import finalproject.springbackend.backend.entity.User;
import finalproject.springbackend.backend.monitoring.AppMetrics;
import finalproject.springbackend.backend.security.AuthCookie;
import finalproject.springbackend.backend.security.JwtUtil;
import finalproject.springbackend.backend.security.LoginRateLimiter;
import finalproject.springbackend.backend.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private static final Logger logger = LoggerFactory.getLogger(AuthController.class);

    private final AuthService authService;
    private final JwtUtil jwtUtil;
    private final AuthCookie authCookie;
    private final LoginRateLimiter rateLimiter;
    private final AppMetrics metrics;

    /**
     * 로그인. 토큰은 응답 본문이 아니라 HttpOnly 쿠키로 내려보내 페이지 스크립트가 읽지 못하게 한다.
     * 같은 IP에서 실패가 많으면 429로 잠시 막는다.
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest loginRequest, HttpServletRequest request) {
        String clientIp = request.getRemoteAddr();
        Duration wait = rateLimiter.retryAfter(clientIp);
        if (!wait.isZero()) {
            metrics.loginBlocked();
            long minutes = Math.max(1, (wait.toSeconds() + 59) / 60);
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header(HttpHeaders.RETRY_AFTER, String.valueOf(Math.max(1, wait.toSeconds())))
                    .body(Map.of("message", "로그인 시도가 너무 많아요. " + minutes + "분 뒤에 다시 시도해주세요."));
        }

        User user = authService.authenticate(loginRequest.getEmail(), loginRequest.getPassword());
        if (user == null) {
            rateLimiter.recordFailure(clientIp);
            metrics.loginFailed();
            logger.info("Login failed for {}", mask(loginRequest.getEmail()));
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "이메일 또는 비밀번호가 잘못되었습니다."));
        }

        metrics.loginSucceeded();
        logger.debug("Login successful for user id {}", user.getId());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, authCookie.issue(jwtUtil.generateToken(user.getEmail())))
                .body(Map.of("user", toDto(user)));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest registerRequest) {
        String email = registerRequest.getEmail().strip().toLowerCase();
        if (authService.existsByEmail(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "이미 존재하는 이메일입니다."));
        }
        if (authService.existsByName(registerRequest.getName())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "이미 사용중인 이름입니다."));
        }
        User user = authService.register(email, registerRequest.getPassword(), registerRequest.getName());
        metrics.userRegistered();
        logger.info("Registration successful for user id {}", user.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(user));
    }

    /** 현재 로그인한 사용자. 새로고침 뒤 화면이 로그인 상태를 되살릴 때 쓴다. */
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(Principal principal) {
        User user = principal == null ? null : authService.findByEmail(principal.getName());
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "인증이 필요합니다."));
        }
        return ResponseEntity.ok(toDto(user));
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout() {
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, authCookie.clear())
                .body(Map.of("message", "로그아웃 되었습니다."));
    }

    private static UserDTO toDto(User user) {
        return UserDTO.builder()
                .id(user.getId())
                .email(user.getEmail())
                .name(user.getName())
                .role(user.getRole())
                .build();
    }

    /** 로그에 이메일 전체를 남기지 않는다: ab***@example.com */
    private static String mask(String email) {
        if (email == null) return "-";
        int at = email.indexOf('@');
        if (at <= 0) return "***";
        return email.substring(0, Math.min(2, at)) + "***" + email.substring(at);
    }
}
