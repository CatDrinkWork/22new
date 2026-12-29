FROM eclipse-temurin:21-jre
WORKDIR /app
COPY target/seller-dashboard-api-0.1.0.jar app.jar
ENV JAVA_OPTS=""
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
