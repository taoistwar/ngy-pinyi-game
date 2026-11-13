# 魔搭 Docker 创空间固定要求：容器内监听 0.0.0.0:7860，端口不可修改
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /home/user/app
ENV NODE_ENV=production PORT=7860
COPY package*.json ./
# 前端依赖已在构建阶段打进 dist，运行镜像只需要 express 与 compression
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY server ./server
USER node
EXPOSE 7860
CMD ["node", "server/index.js"]
