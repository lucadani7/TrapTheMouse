# syntax=docker/dockerfile:1

# ---- Build stage: Maven + JDK 21. The Vaadin plugin builds the production frontend bundle. ----
FROM eclipse-temurin:21-jdk AS build
WORKDIR /workspace

# Dependencies first, so they stay cached while only the sources change.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN ./mvnw -B -ntp dependency:go-offline

COPY package.json package-lock.json pnpm-workspace.yaml .npmrc tsconfig.json types.d.ts vite.config.ts ./
COPY src/ src/
# Tests run in CI; the image build only packages.
# Vite inlines this PUBLIC key into the frontend bundle at build time (not a secret).
ARG VITE_CLERK_PUBLISHABLE_KEY
ENV VITE_CLERK_PUBLISHABLE_KEY=$VITE_CLERK_PUBLISHABLE_KEY
RUN ./mvnw -B -ntp -DskipTests package

# ---- Runtime stage: only a JRE and the jar ----
FROM eclipse-temurin:21-jre
RUN useradd --system --create-home --uid 1001 app
WORKDIR /app
COPY --from=build /workspace/target/*-SNAPSHOT.jar app.jar
USER app

EXPOSE 8080
# Configuration comes from the environment: SPRING_DATASOURCE_URL, SPRING_DATASOURCE_USERNAME,
# SPRING_DATASOURCE_PASSWORD and CLERK_ISSUER_URI. Never bake secrets into the image.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75"
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
