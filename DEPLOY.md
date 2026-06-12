# Follow Me · 部署指南

三种部署场景，按需选用。

---

## 场景 1：本地 / 内网（最简单）

适合自用、内网局域网共享。

```bash
git clone https://github.com/CnFred-Nick/Reader-Coach.git
cd Reader-Coach
docker compose up -d --build
```

打开 http://localhost:3001/App.html 即可。

要换端口（比如已经占了 3001）：

```bash
HOST_PORT=8080 docker compose up -d
```

---

## 场景 2：公网部署 + 自动 HTTPS（推荐）

需要：一台公网服务器（VPS / 阿里云 / 腾讯云任意 Linux 主机）+ 已解析到该服务器的域名。

### Step 1 · 域名解析

去域名服务商加一条 A 记录：

```
read.your-domain.com  →  你的服务器 IP
```

等待 1–5 分钟生效，`dig read.your-domain.com` 能看到 IP 就 OK。

### Step 2 · 准备环境变量

```bash
git clone https://github.com/CnFred-Nick/Reader-Coach.git
cd Reader-Coach
cp .env.example .env
nano .env       # 改 DOMAIN 和 ACME_EMAIL
```

### Step 3 · 启动

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

首次启动 Caddy 会自动从 Let's Encrypt 申请证书（约 30 秒），看日志：

```bash
docker compose logs -f caddy
```

看到 `certificate obtained successfully` 就部署完成。

浏览器打开 `https://read.your-domain.com/App.html` 即可。

### Step 4 · 服务器防火墙放行

确保 80 / 443 端口对外开放（云厂商安全组、`ufw allow 80,443/tcp`）。

---

## 场景 3：用 GHCR 构建好的镜像（不在服务器上 build）

省去服务器上的构建时间和资源。GitHub Actions 已自动推送 `ghcr.io/cnfred-nick/reader-coach:latest`。

修改 `docker-compose.yml`，把 `build:` 段换成：

```yaml
services:
  app:
    image: ghcr.io/cnfred-nick/reader-coach:latest
```

然后：

```bash
docker compose pull && docker compose up -d
```

---

## 常用运维命令

```bash
# 查看运行状态
docker compose ps

# 看应用日志
docker compose logs -f app

# 看 Caddy 日志（HTTPS 问题排查）
docker compose logs -f caddy

# 重启单服务
docker compose restart app

# 更新到最新版（拉镜像方式）
docker compose pull && docker compose up -d

# 更新到最新版（自构建方式）
git pull && docker compose up -d --build

# 停止
docker compose down

# 停止并清除卷（会丢失 Caddy 证书缓存，下次重新申请）
docker compose down -v
```

---

## 资源占用参考

| 项 | 内存 | 备注 |
|---|---|---|
| app 容器空载 | ~80 MB | Node 22 + Express |
| app 高峰（同时 5 个 TTS 请求） | ~250 MB | msedge-tts WebSocket |
| Caddy 容器 | ~30 MB | |
| 总计（生产部署） | **~300 MB** | 1 GB 内存的小机器完全够用 |

`docker-compose.yml` 设了 512 MB 软上限，超出会重启容器（不会拖垮宿主机）。

---

## 数据持久化

⚠️ Follow Me 是**前端本地存储型应用**——所有用户数据（生词本、文章库、打卡记录）都在用户浏览器 IndexedDB 里，**不在服务器上**。

服务器端唯一的状态是：
- Caddy 的 Let's Encrypt 证书缓存（已用 docker volume 持久化）
- TTS 路由的 LRU 内存缓存（重启会丢，影响不大）
- 在线词典的 LRU 内存缓存（重启会丢，影响不大）

所以**你不需要做数据库备份**，用户数据用户自己导出 JSON 即可。

---

## 问题排查

### Caddy 拿不到证书 / 一直卡在 acme

- 检查域名 A 记录是否已生效：`dig +short read.your-domain.com`
- 检查 80 端口是否对外开放（Let's Encrypt 用 80 端口做验证）：`curl -I http://read.your-domain.com`
- 检查 ACME_EMAIL 是否填了
- 看完整日志：`docker compose logs caddy | grep -i acme`

### TTS 朗读没声音

- 浏览器 console 看是否有报错
- 直接打 health：`curl https://your-domain.com/api/health` 应该返回 `{"ok":true,"provider":"edge-tts"}`
- Edge TTS 上游偶尔抽风，应用已自带 3 次指数退避重试。如果持续失败，重启 app 容器：`docker compose restart app`

### 502 Bad Gateway

- 看 app 容器是否在跑：`docker compose ps`
- 看健康检查：`docker inspect follow-me --format='{{.State.Health.Status}}'`
- 看应用日志：`docker compose logs app | tail -50`
