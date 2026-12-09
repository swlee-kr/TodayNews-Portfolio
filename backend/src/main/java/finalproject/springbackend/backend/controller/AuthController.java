package finalproject.springbackend.backend.controller;

import finalproject.springbackend.backend.dto.LoginRequest;
import finalproject.springbackend.backend.dto.LoginResponse;
import finalproject.springbackend.backend.dto.RegisterRequest;
import finalproject.springbackend.backend.dto.UserDTO;
import finalproject.springbackend.backend.entity.User;
import finalproject.springbackend.backend.monitoring.AppMetrics;
import finalproject.springbackend.backend.service.AuthService;
import finalproject.springbackend.backend.security.JwtUtil;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private static final Logger logger = LoggerFactory.getLogger(AuthController.class);

    @Autowired
    private AuthService authService;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private AppMetrics metrics;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest loginRequest) {
        try {
            logger.info("Login attempt for email: {}", loginRequest.getEmail());
            User user = authService.authenticate(loginRequest.getEmail(), loginRequest.getPassword());
            if (user != null) {
                String token = jwtUtil.generateToken(user.getEmail());
                LoginResponse response = LoginResponse.builder()
                        .token(token)
                        .user(UserDTO.builder()
                                .id(user.getId())
                                .email(user.getEmail())
                                .name(user.getName())
                                .role(user.getRole())
                                .build())
                        .build();
                metrics.loginSucceeded();
                logger.info("Login successful for user: {}", user.getEmail());
                return ResponseEntity.ok(response);
            } else {
                metrics.loginFailed();
                logger.warn("Login failed for email: {}", loginRequest.getEmail());
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "이메일 또는 비밀번호가 잘못되었습니다."));
            }
        } catch (Exception e) {
            logger.error("Login error for email: " + loginRequest.getEmail(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "서버 오류가 발생했습니다."));
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest registerRequest) {
        try {
            logger.info("Registration attempt for email: {}", registerRequest.getEmail());
            if (authService.existsByEmail(registerRequest.getEmail())) {
                logger.warn("Registration failed - email already exists: {}", registerRequest.getEmail());
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("message", "이미 존재하는 이메일입니다."));
            }

            if (authService.existsByName(registerRequest.getName())) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("message", "이미 사용중인 이름입니다."));
            }

            User user = authService.register(
                    registerRequest.getEmail(),
                    registerRequest.getPassword(),
                    registerRequest.getName()
            );
            UserDTO userDTO = UserDTO.builder()
                    .id(user.getId())
                    .email(user.getEmail())
                    .name(user.getName())
                    .role(user.getRole())
                    .build();
            metrics.userRegistered();
            logger.info("Registration successful for user: {}", user.getEmail());
            return ResponseEntity.status(HttpStatus.CREATED).body(userDTO);
        } catch (Exception e) {
            logger.error("Registration error for email: " + registerRequest.getEmail(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "서버 오류가 발생했습니다."));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(HttpServletRequest request) {
        try {
            String token = extractTokenFromRequest(request);
            if (token != null && jwtUtil.validateToken(token)) {
                String email = jwtUtil.getEmailFromToken(token);
                User user = authService.findByEmail(email);
                if (user != null) {
                    UserDTO userDTO = UserDTO.builder()
                            .id(user.getId())
                            .email(user.getEmail())
                            .name(user.getName())
                            .role(user.getRole())
                            .build();
                    return ResponseEntity.ok(userDTO);
                }
            }
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "인증이 필요합니다."));
        } catch (Exception e) {
            logger.error("Error getting current user", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("message", "서버 오류가 발생했습니다."));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout() {
        return ResponseEntity.ok(Map.of("message", "로그아웃 되었습니다."));
    }

    private String extractTokenFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (bearerToken != null && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}
