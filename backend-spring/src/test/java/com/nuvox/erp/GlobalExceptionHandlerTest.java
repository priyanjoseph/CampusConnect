package com.nuvox.erp;

import com.nuvox.erp.common.GlobalExceptionHandler;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class GlobalExceptionHandlerTest {

    private MockMvc mockMvc;

    @RestController
    static class TestThrowingController {
        @GetMapping("/test/internal-error")
        public String throwInternal() {
            throw new RuntimeException("jdbc:mysql://secret-tidb-host:4000 password=super-secret");
        }

        @GetMapping("/test/forbidden")
        public String throwForbidden() {
            throw new AccessDeniedException("Role TEACHER missing");
        }

        @GetMapping("/test/unauthorized")
        public String throwUnauthorized() {
            throw new AuthenticationCredentialsNotFoundException("Token missing");
        }

        @PostMapping("/test/validate")
        public String validate(@Valid @RequestBody ValidationPayload payload) {
            return payload.name;
        }
    }

    static class ValidationPayload {
        @NotBlank(message = "Name must not be blank")
        public String name;
    }

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new TestThrowingController())
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void testInternalErrorDoesNotLeakExceptionDetails() throws Exception {
        mockMvc.perform(get("/test/internal-error"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("An internal server error occurred"))
                .andExpect(content().string(not(containsString("secret-tidb-host"))))
                .andExpect(content().string(not(containsString("super-secret"))))
                .andExpect(content().string(not(containsString("jdbc"))));
    }

    @Test
    void testAccessDeniedReturns403() throws Exception {
        mockMvc.perform(get("/test/forbidden"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Access denied"));
    }

    @Test
    void testAuthenticationFailureReturns401() throws Exception {
        mockMvc.perform(get("/test/unauthorized"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Authentication required"));
    }

    @Test
    void testValidationErrorsPreservedSafely() throws Exception {
        mockMvc.perform(post("/test/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.data.name").value("Name must not be blank"));
    }
}
