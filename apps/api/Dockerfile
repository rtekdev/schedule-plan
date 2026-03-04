FROM node:20-alpine
WORKDIR /app

RUN corepack enable

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json ./apps/api/package.json
COPY packages/shared/package.json ./packages/shared/package.json

RUN pnpm install --frozen-lockfile=false

COPY . .

WORKDIR /app/apps/api
EXPOSE 4000

CMD ["sh", "-c", "pnpm prisma:push && pnpm dev"]
