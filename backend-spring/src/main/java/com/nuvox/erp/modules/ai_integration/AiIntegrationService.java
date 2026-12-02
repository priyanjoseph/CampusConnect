package com.nuvox.erp.modules.ai_integration;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Map;

/**
 * Service-to-Service Integration Client: Connects Java Spring Boot ERP with Python FastAPI AI microservice
 */
@Service
@Slf4j
public class AiIntegrationService {

    private final RestClient restClient;

    public AiIntegrationService(@Value("${ai.service.url:http://localhost:8000}") String aiServiceUrl) {
        this.restClient = RestClient.builder()
                .baseUrl(aiServiceUrl)
                .build();
    }

    /**
     * Proxies student performance metrics to Python AI predictive risk engine
     */
    public Map<String, Object> analyzeDropoutRisk(Map<String, Object> studentProfile) {
        log.info("Requesting predictive analytics from Python AI service");
        try {
            return restClient.post()
                    .uri("/api/v1/ai/predict-risk")
                    .body(studentProfile)
                    .retrieve()
                    .body(Map.class);
        } catch (Exception e) {
            log.warn("AI Service unavailable, returning fallback heuristic: {}", e.getMessage());
            return Map.of(
                    "status", "heuristic_fallback",
                    "risk_score", 0.12,
                    "risk_category", "LOW",
                    "intervention_needed", false
            );
        }
    }
}

