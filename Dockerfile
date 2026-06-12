# ── Follow Me · Dockerfile ────────────────────────────────
# 多阶段构建：deps 阶段安装依赖，runtime 阶段只保留生产文件
# 后端 server.js 通过 express.static(path.join(__dirname, '..')) 服务整个项目根目录
# 所以容器内必须保持 /app/api 工作目录结构。

# ── 阶段 1：依赖安装 ──────────────────────────────────────
FROM node:22-alpine AS deps

WORKDIR /app/api

# 单独拷贝 package.json，利用 Docker 层缓存
COPY api/package*.json ./

# 安装仅生产依赖
RUN npm ci --omit=dev && npm cache clean --force

# ── 阶段 2：运行时镜像 ────────────────────────────────────
FROM node:22-alpine AS runtime

# 时区设为上海（日志时间更友好）
RUN apk add --no-cache tzdata wget && \
    cp /usr/share/zoneinfo/Asia/Shanghai /etc/localtime && \
    echo "Asia/Shanghai" > /etc/timezone && \
    apk del tzdata

WORKDIR /app

# 从 deps 阶段拷贝已安装的依赖
COPY --from=deps /app/api/node_modules ./api/node_modules

# 拷贝项目代码（受 .dockerignore 过滤，不会带入 node_modules / .env 等）
COPY . .

# 切到 api 目录运行
WORKDIR /app/api

# 非 root 用户运行
RUN chown -R node:node /app
USER node

# Express 默认端口
EXPOSE 3001

# 健康检查
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3001/api/health > /dev/null 2>&1 || exit 1

# 生产环境
ENV NODE_ENV=production

CMD ["node", "server.js"]
