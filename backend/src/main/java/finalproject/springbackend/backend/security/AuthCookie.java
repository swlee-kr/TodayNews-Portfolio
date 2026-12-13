package finalproject.springbackend.backend.security;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * 로그인 토큰을 담는 쿠키. HttpOnly라 페이지의 스크립트가 읽을 수 없어 XSS가 생겨도 토큰을 훔쳐 갈 수 없다.
 * SameSite=Lax라 다른 사이트에서 보낸 POST·DELETE에는 실리지 않는다.
 */
@Component
public class AuthCookie {
    public static final String NAME = "tn_auth";

    private final boolean secure;
    private final Duration maxAge;

    public AuthCookie(@Value("${auth.cookie.secure:true}") boolean secure, JwtUtil jwtUtil) {
        this.secure = secure;
        this.maxAge = jwtUtil.validity();
    }

    public String issue(String token) {
        return build(token, maxAge);
    }

    public String clear() {
        return build("", Duration.ZERO);
    }

    private String build(String value, Duration age) {
        return ResponseCookie.from(NAME, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path("/api")
                .maxAge(age)
                .build()
                .toString();
    }

    public static String read(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        for (Cookie c : cookies) {
            if (NAME.equals(c.getName()) && !c.getValue().isBlank()) return c.getValue();
        }
        return null;
    }
}
