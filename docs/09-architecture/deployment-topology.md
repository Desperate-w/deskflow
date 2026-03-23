# FlowDesk AI — 部署拓扑设计

> **版本**：v1.0-MVP
> **部署方式**：Docker Compose 单机部署

---

## 一、部署架构图

```mermaid
graph TB
    subgraph 互联网
        Browser["浏览器<br/>(管理后台/工作台)"]
        WidgetSite["第三方网站<br/>(嵌入Widget)"]
    end

    subgraph 服务器["单台服务器 (推荐 4核8GB)"]
        subgraph Docker["Docker Compose"]
            Nginx["Nginx<br/>:80/:443<br/>反向代理"]

            subgraph App["应用容器"]
                Frontend["flowdesk-web<br/>Next.js<br/>:3000"]
                Backend["flowdesk-api<br/>FastAPI/Uvicorn<br/>:8080"]
            end

            subgraph Data["数据容器"]
                PG["PostgreSQL 16<br/>:5432"]
                Redis["Redis 7<br/>:6379"]
                Chroma["ChromaDB<br/>:8000"]
            end
        end

        Volumes["Docker Volumes<br/>pg_data / redis_data<br/>chroma_data / uploads"]
    end

    subgraph 外部服务
        DeepSeek["DeepSeek API<br/>https://api.deepseek.com"]
    end

    Browser --> Nginx
    WidgetSite --> Nginx
    Nginx --> Frontend
    Nginx --> Backend
    Backend --> PG
    Backend --> Redis
    Backend --> Chroma
    Backend --> DeepSeek
    Data --> Volumes
```

---

## 二、容器编排

### 2.1 服务列表

| 服务名 | 镜像 | 端口映射 | 依赖 | 资源限制 |
|--------|------|---------|------|---------|
| `nginx` | nginx:1.25-alpine | 80:80, 443:443 | frontend, backend | 128MB |
| `frontend` | 自建 (Node 18) | 3000 | - | 512MB |
| `backend` | 自建 (Python 3.11) | 8080 | postgres, redis, chromadb | 2GB |
| `postgres` | postgres:16-alpine | 5432 | - | 1GB |
| `redis` | redis:7-alpine | 6379 | - | 256MB |
| `chromadb` | chromadb/chroma:0.5 | 8000 | - | 1GB |

### 2.2 Docker Compose 配置

```yaml
# docker-compose.yml
version: "3.9"

services:
  nginx:
    image: nginx:1.25-alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/ssl:/etc/nginx/ssl:ro
    depends_on:
      - frontend
      - backend
    restart: unless-stopped
    deploy:
      resources:
        limits:
          memory: 128M

  frontend:
    build:
      context: ./flowdesk-web
      dockerfile: Dockerfile
    environment:
      - NEXT_PUBLIC_API_URL=http://backend:8080
      - NEXT_PUBLIC_WS_URL=ws://backend:8080
    depends_on:
      - backend
    restart: unless-stopped
    deploy:
      resources:
        limits:
          memory: 512M

  backend:
    build:
      context: ./flowdesk-api
      dockerfile: Dockerfile
    env_file:
      - .env
    volumes:
      - uploads:/app/uploads
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
      chromadb:
        condition: service_started
    restart: unless-stopped
    deploy:
      resources:
        limits:
          memory: 2G

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: flowdesk
      POSTGRES_USER: flowdesk
      POSTGRES_PASSWORD: ${DB_PASSWORD:-flowdesk_secret}
    volumes:
      - pg_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U flowdesk"]
      interval: 10s
      timeout: 5s
      retries: 5
    restart: unless-stopped
    deploy:
      resources:
        limits:
          memory: 1G

  redis:
    image: redis:7-alpine
    command: redis-server --maxmemory 256mb --maxmemory-policy allkeys-lru
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5
    restart: unless-stopped
    deploy:
      resources:
        limits:
          memory: 256M

  chromadb:
    image: chromadb/chroma:latest
    volumes:
      - chroma_data:/chroma/chroma
    environment:
      - IS_PERSISTENT=TRUE
    restart: unless-stopped
    deploy:
      resources:
        limits:
          memory: 1G

volumes:
  pg_data:
  redis_data:
  chroma_data:
  uploads:
```

---

## 三、Nginx 配置

```nginx
# nginx/nginx.conf
upstream frontend {
    server frontend:3000;
}

upstream backend {
    server backend:8080;
}

server {
    listen 80;
    server_name _;

    client_max_body_size 25M;

    # API 请求代理到后端
    location /api/ {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 120s;
    }

    # WebSocket 代理
    location /ws/ {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }

    # 健康检查
    location /health {
        proxy_pass http://backend;
    }

    # Widget JS 静态文件 (CDN缓存)
    location /widget.js {
        proxy_pass http://frontend;
        expires 1h;
        add_header Cache-Control "public, immutable";
    }

    # 前端页面
    location / {
        proxy_pass http://frontend;
        proxy_set_header Host $host;
    }
}
```

---

## 四、Dockerfile

### 4.1 后端

```dockerfile
# flowdesk-api/Dockerfile
FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    libmagic1 && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8080

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8080", "--workers", "2"]
```

### 4.2 前端

```dockerfile
# flowdesk-web/Dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM node:18-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

EXPOSE 3000
CMD ["node", "server.js"]
```

---

## 五、部署流程

```
1. 准备服务器 (4核8GB, Ubuntu 22.04)
      ↓
2. 安装 Docker + Docker Compose
      ↓
3. 克隆项目代码
   git clone <repo> && cd flowdesk
      ↓
4. 配置环境变量
   cp .env.example .env && vim .env
      ↓
5. 构建并启动
   docker compose build
   docker compose up -d
      ↓
6. 数据库初始化
   docker compose exec backend alembic upgrade head
   docker compose exec backend python scripts/create_admin.py
      ↓
7. 验证
   curl http://localhost/health
   curl http://localhost/api/v1/auth/me (with token)
      ↓
8. 配置域名 + SSL (可选)
   安装 certbot, 配置 nginx ssl
```

---

## 六、服务器规格建议

| 环境 | CPU | 内存 | 磁盘 | 带宽 |
|------|-----|------|------|------|
| 开发/测试 | 2核 | 4GB | 40GB SSD | 1Mbps |
| MVP生产 | 4核 | 8GB | 80GB SSD | 5Mbps |
| 生产扩展(P1) | 8核 | 16GB | 200GB SSD | 10Mbps |

---

## 七、监控与运维

| 项目 | 方案 |
|------|------|
| 容器状态 | `docker compose ps` / `docker stats` |
| 应用日志 | `docker compose logs -f backend` |
| 健康检查 | 定时curl `/health`，失败告警 |
| 磁盘监控 | `df -h`，uploads目录定期清理 |
| 数据库备份 | cron: `docker compose exec postgres pg_dump -U flowdesk flowdesk > backup.sql` |
| 重启策略 | `restart: unless-stopped`，Docker守护进程自动恢复 |

---

## 八、环境隔离

```
┌───────────────┐  ┌───────────────┐  ┌───────────────┐
│  Development  │  │   Staging     │  │  Production   │
│  本地Docker   │  │  测试服务器    │  │  生产服务器    │
│  .env.dev     │  │  .env.staging │  │  .env.prod    │
│  mock数据     │  │  测试数据      │  │  真实数据      │
└───────────────┘  └───────────────┘  └───────────────┘
```

| 配置项 | Development | Staging | Production |
|--------|------------|---------|------------|
| LOG_LEVEL | DEBUG | INFO | WARNING |
| JWT_EXPIRE | 24h | 4h | 2h |
| CORS_ORIGINS | * | 测试域名 | 生产域名 |
| DB密码 | 简单 | 随机 | 强密码+定期轮换 |
