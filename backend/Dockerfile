# ---- build ----
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B -DskipTests package

# ---- run ----
FROM eclipse-temurin:21-jre
# pg_dump for database backups — from PostgreSQL's own repository, as it must match the server (17).
RUN apt-get update -qq \
    && apt-get install -y -qq --no-install-recommends postgresql-common ca-certificates \
    && /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y >/dev/null \
    && apt-get install -y -qq --no-install-recommends postgresql-client-17 \
    && rm -rf /var/lib/apt/lists/*
RUN groupadd --system app && useradd --system --gid app --home /app app
WORKDIR /app
COPY --from=build /workspace/target/mittimoney-api.jar app.jar
USER app
EXPOSE 8080
# Last, so a new build number doesn't rebuild the layers above. Served at /api/public/build.
ARG BUILD_NUMBER=dev
ARG BUILD_SHA=dev
ARG BUILD_TIME=
ENV BUILD_NUMBER=$BUILD_NUMBER BUILD_SHA=$BUILD_SHA BUILD_TIME=$BUILD_TIME
# A fixed heap, held from startup. Besides steady performance, this keeps the VM's memory use above 20%: Oracle can
# reclaim an Always Free instance when CPU, network and memory all stay under 20% for 7 days.
ENV JAVA_OPTS="-Xms2g -Xmx2g -XX:+AlwaysPreTouch -XX:+UseG1GC -Duser.timezone=UTC"
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- http://localhost:8080/actuator/health/readiness || exit 1
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar app.jar"]
