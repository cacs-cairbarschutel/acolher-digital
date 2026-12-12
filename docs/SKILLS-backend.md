# SKILLS-backend.md — Diretrizes de Engenharia e Qualidade Back-end (AcolherDigital)

> **Propósito:** Guia técnico, operacional e determinístico para agentes de IA e engenheiros no desenvolvimento do back-end do **AcolherDigital (CACS)**.
> **Stack:** Java 23 · Spring Boot 3.x · Spring Security · Spring Data JPA · Flyway · MySQL 8.x · Thymeleaf + OpenHTMLtoPDF · SpringDoc OpenAPI 3 (Swagger UI).
> **Infraestrutura:** Docker Compose (`backend` + `reverse-proxy` TLS) na **VPS HostGator (4 GB RAM / 100 GB SSD)** + **MySQL 8.x externo** via SSL/TLS.

---

## 1. Hierarquia de Decisão e Governança

Em caso de conflito ou dúvida durante a implementação, respeite rigorosamente esta ordem de autoridade:

1. **`SRS.md` e Regras de Negócio (`RN-01`..`RN-16`)**: Fonte canônica de requisitos, invariantes clínicas, sigilo deontológico e matriz RBAC.
2. **`DATA_MODEL.md`**: Fonte da verdade para tabelas, colunas, constraints, tipos MySQL 8.x e criptografia `AES-256-GCM`.
3. **`api_contract.md` e `ARCHITECTURE.