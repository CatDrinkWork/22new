# TikTok MX Dashboard - Full Stack

包含 Vue 前端、Java Spring Boot 后端、数据库配置与 Docker Compose。

## 目录
- frontend-vue: Vue 3 + Vite 前端
- backend-java: Java 21 + Spring Boot 后端
- data: 本地数据/示例数据
- docker-compose.yml: PostgreSQL 等服务配置

## 启动前端
cd frontend-vue
npm install
npm run dev

## 启动 Java 后端
cd backend-java
mvn spring-boot:run

## 启动数据库
docker compose up -d
