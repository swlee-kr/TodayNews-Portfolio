package finalproject.springbackend.backend.service;

import finalproject.springbackend.backend.entity.User;

public interface AuthService {
    boolean existsByEmail(String email);
    boolean existsByName(String name);
    User register(String email, String password, String name);
    User authenticate(String email, String password);
    User findByEmail(String email);
}
