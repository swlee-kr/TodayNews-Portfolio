package finalproject.springbackend.backend.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Set;

/**
 * 쿠키 인증의 CSRF 방어(OWASP "Custom Request Header").
 * 상태를 바꾸는 요청은 X-Requested-With 헤더가 있어야 한다. 다른 사이트의 form이나 img는 이 헤더를 붙일 수 없고,
 * 스크립트로 붙이면 CORS 사전 요청이 일어나 허용한 프론트 주소가 아니면 막힌다. SameSite=Lax 쿠키와 함께 이중으로 막는다.
 * Authorization 헤더로 인증하는 API 클라이언트는 쿠키를 쓰지 않으므로 검사하지 않는다.
 */
public class CsrfHeaderFilter extends OncePerRequestFilter {
    private static final Set<String> SAFE = Set.of("GET", "HEAD", "OPTIONS", "TRACE");

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        boolean unsafe = !SAFE.contains(request.getMethod());
        String auth = request.getHeader("Authorization");
        boolean bearer = auth != null && auth.startsWith("Bearer ");
        if (unsafe && !bearer && request.getHeader("X-Requested-With") == null) {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write("{\"message\":\"잘못된 요청입니다.\"}");
            return;
        }
        chain.doFilter(request, response);
    }
}
