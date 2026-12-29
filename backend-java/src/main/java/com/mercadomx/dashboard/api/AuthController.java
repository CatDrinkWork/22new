package com.mercadomx.dashboard.api;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
  public record RegisterRequest(@NotBlank @Email String email, @NotBlank @Size(min = 12, max = 200) String password, @Size(max = 80) String name) {}
  public record AuthResponse(String message, boolean demoOnly) {}

  @PostMapping("/register")
  @ResponseStatus(HttpStatus.NOT_IMPLEMENTED)
  public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
    return new AuthResponse("Registration will be implemented with PostgreSQL and Spring Security.", true);
  }
}
