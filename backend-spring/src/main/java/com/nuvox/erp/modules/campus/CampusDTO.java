package com.nuvox.erp.modules.campus;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class CampusDTO {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Response {
        private String id;
        private String organizationId;
        private String name;
        private String code;
        private String city;
        private String state;
        private String country;
        private String address;
        private String phone;
        private String email;
        private String timezone;
        private String currency;
        private String status;
        private LocalDateTime createdAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateRequest {
        @NotBlank(message = "Campus name is required")
        private String name;

        @NotBlank(message = "Campus code is required")
        private String code;

        @NotBlank(message = "City is required")
        private String city;

        private String state;
        private String country;

        @NotBlank(message = "Address is required")
        private String address;

        @NotBlank(message = "Phone number is required")
        private String phone;

        @NotBlank(message = "Email is required")
        @Email(message = "Valid email is required")
        private String email;

        private String timezone;
        private String currency;
    }
}

