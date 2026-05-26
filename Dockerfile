# ── Follow Me · Dockerfile ────────────────────────────────
# 单容器：Node 后端同时托管 Express API + 前端静态文件
# 后端 server.js 通过 express.static(path.join(__dirname, '..'))
# 服务整个项目根目录，因此 WORKDIR 必须保持 /app/api 结构。

FROM node:20-alpine

# 时区设为上海（日志时间更友好；可选）
RUN apk add --no-cache tzdata && \
    cp /usr/share/zoneinfo/Asia/Shanghai /etc/localtime && \
    echo "Asia/Shanghai" > /etc/timezone

# 工作目录
WORKDIR /app

# 1) 先单独拷贝 package.json，利用层缓存加速 rebuild
COPY api/package*.json ./api/

# 2) 安装依赖（仅生产依赖）
RUN cd api && npm ci --omit=dev && npm cache clean --force

# 3) 拷贝项目其他文件
COPY . .

# 4) 切到 api 目录运行
WORKDIR /app/api

# 5) 非 root 用户（更安全）
RUN chown -R node:node /app
USER node

# Express 默认监听 3001
EXPOSE 3001

# 健康检查
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3001/api/health || exit 1

CMD ["node", "server.js"]
