#!/bin/bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${CYAN}╔══════════════════════════════════════╗${NC}"
echo -e "${CYAN}║  FlowDesk AI - 开发环境启动脚本     ║${NC}"
echo -e "${CYAN}╚══════════════════════════════════════╝${NC}"

# 1) Start infrastructure
echo -e "\n${YELLOW}[1/5] 启动基础设施 (PostgreSQL, Redis, ChromaDB)...${NC}"
docker compose -f docker-compose.dev.yml up -d
echo -e "${GREEN}✓ 基础设施已启动${NC}"

# 2) Wait for PostgreSQL
echo -e "\n${YELLOW}[2/5] 等待 PostgreSQL 就绪...${NC}"
for i in $(seq 1 30); do
    if docker compose -f docker-compose.dev.yml exec -T postgres pg_isready -U flowdesk > /dev/null 2>&1; then
        echo -e "${GREEN}✓ PostgreSQL 已就绪${NC}"
        break
    fi
    if [ "$i" -eq 30 ]; then
        echo "✗ PostgreSQL 启动超时"
        exit 1
    fi
    sleep 1
done

# 3) Run database migrations
echo -e "\n${YELLOW}[3/5] 运行数据库迁移...${NC}"
cd backend
if [ ! -d ".venv" ]; then
    echo "  创建虚拟环境..."
    python3 -m venv .venv
fi
source .venv/bin/activate
pip install -q -r requirements.txt
alembic upgrade head
echo -e "${GREEN}✓ 数据库迁移完成${NC}"

# 4) Create admin user if needed
echo -e "\n${YELLOW}[4/5] 初始化管理员账户...${NC}"
python scripts/init_admin.py 2>/dev/null || echo "  (管理员初始化跳过)"
echo -e "${GREEN}✓ 管理员账户就绪${NC}"
cd "$PROJECT_ROOT"

# 5) Install frontend dependencies
echo -e "\n${YELLOW}[5/5] 安装前端依赖...${NC}"
cd frontend
if [ ! -d "node_modules" ]; then
    npm install
fi
cd "$PROJECT_ROOT"
echo -e "${GREEN}✓ 前端依赖就绪${NC}"

echo ""
echo -e "${CYAN}══════════════════════════════════════${NC}"
echo -e "${GREEN}✓ 开发环境准备完毕！${NC}"
echo ""
echo -e "  启动后端:  ${YELLOW}cd backend && source .venv/bin/activate && uvicorn app.main:app --reload${NC}"
echo -e "  启动前端:  ${YELLOW}cd frontend && npm run dev${NC}"
echo ""
echo -e "  后端地址:  http://localhost:8000"
echo -e "  前端地址:  http://localhost:3000"
echo -e "  API文档:   http://localhost:8000/docs"
echo -e "${CYAN}══════════════════════════════════════${NC}"
