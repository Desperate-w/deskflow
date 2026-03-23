#!/bin/bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

echo "🛑 停止 FlowDesk AI 基础设施..."
docker compose -f docker-compose.dev.yml down
echo "✓ 已停止"
