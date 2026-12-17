# Build stage
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

COPY pom.xml .
COPY src ./src
RUN mvn clean package -Dapi-only -DskipTests -B \
 && cp target/manager-1.0.0.jar /tmp/app.jar \
 && java -Djarmode=tools -jar /tmp/app.jar extract --destination /app/extracted

# Run stage
FROM eclipse-temurin:21-jre-jammy
WORKDIR /app
COPY --from=build /app/extracted/ ./

ENV JAVA_OPTS="-Xms64m -Xmx144m -Xss256k -XX:MaxMetaspaceSize=100m -XX:ReservedCodeCacheSize=24m -XX:MaxDirectMemorySize=24m -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:+ExitOnOutOfMemoryError -Djava.security.egd=file:/dev/./urandom"

# AppCDS training run: H2, no seeding, no Flyway; exits immediately after context refresh.
RUN java $JAVA_OPTS -XX:ArchiveClassesAtExit=/app/app.jsa \
      -Dspring.context.exit=onRefresh -Dspring.profiles.active=prod \
      -Dapp.seed.enabled=false -Dspring.flyway.enabled=false \
      -Dspring.jpa.hibernate.ddl-auto=create-drop \
      -Dapp.jwt.secret=cdsTrainingDummySecretKeyAtLeast32Bytes! \
      -Dspring.datasource.url="jdbc:h2:mem:cds;DB_CLOSE_DELAY=-1" \
      -jar app.jar || echo "CDS training failed; continuing without archive"

EXPOSE 8080
ENV PORT=8080

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -Xshare:auto -XX:SharedArchiveFile=/app/app.jsa -Dspring.profiles.active=${SPRING_PROFILES_ACTIVE:-prod} -Dserver.port=${PORT:-8080} -jar app.jar"]
