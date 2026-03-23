#!/bin/bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

echo "╔══════════════════════════════════════╗"
echo "║  FlowDesk AI - Docker 全容器启动     ║"
echo "╚══════════════════════════════════════╝"

if [ ! -f .env.docker ]; then
    echo "✗ 缺少 .env.docker 文件"
    exit 1
fi

cp .env.docker .env.docker.active

echo "[1/3] 构建镜像..."
docker compose build

echo "[2/3] 启动所有服务..."
docker compose --env-file .env.docker up -d

echo "[3/3] 等待后端就绪..."
for i in $(seq 1 60); do
    if curl -sf http://localhost/health > /dev/null 2>&1; then
        echo "✓ 所有服务就绪!"
        echo ""
        echo "  访问地址: http://localhost"
        exit 0
    fi
    sleep 2
done

echo "⚠ 服务启动超时，请检查日志: docker compose logs"
