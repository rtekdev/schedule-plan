# Saldia - Planer budżetu domowego

Lokalna aplikacja do planowania finansów domowych (Web + Android) oparta o:

- `PostgreSQL`
- `Prisma`
- `Fastify` API
- `Next.js` Web
- `Expo React Native` Mobile

## Funkcje MVP

- wpisy wydatków/przychodów (ACTUAL/PLANNED)
- kategorie i budżet miesięczny
- opłaty cykliczne + generator zaplanowanych wpisów
- wishlista zakupów
- scenariusze ręczne
- dashboard (saldo, top koszty)
- konta użytkowników (email/hasło + Google OAuth)
- unikalny nick incognito (`2..12`, `a-z0-9._`)
- onboarding wizard (setup + edukacja) na web i mobile
- status onboardingu współdzielony między urządzeniami
- preferencja motywu użytkownika (LIGHT/DARK/SYSTEM)
- backup/restore PostgreSQL

## Struktura repo

- `apps/api` - backend Fastify + Prisma
- `apps/web` - aplikacja webowa Next.js
- `apps/mobile` - aplikacja mobilna Expo (Android)
- `packages/shared` - wspólne schematy i typy
- `scripts/backup` - backup/restore DB

## Wymagania

- Node.js 20+
- pnpm 10+
- Docker + Docker Compose

## Szybki start (lokalnie)

1. Skopiuj env (global + per app):

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cp apps/mobile/.env.example apps/mobile/.env
```

2. Zainstaluj zależności:

```bash
pnpm install
```

3. Uruchom bazę, API i web:

```bash
docker compose up -d postgres
pnpm --filter api prisma:generate
# start clean (wymagane po migracji na multi-user):
pnpm --filter api exec prisma db push --force-reset
pnpm --filter api prisma:seed
pnpm --filter api dev
pnpm --filter web dev
```

Alternatywnie wszystko przez Docker:

```bash
docker compose up -d postgres api web
```

4. Mobile (Android / Expo):

```bash
pnpm --filter mobile start
```

Domyślnie start idzie przez `--tunnel` (lepsze dla Expo Go).  
Jeśli chcesz LAN:

```bash
pnpm --filter mobile start:lan
```

Ustaw `EXPO_PUBLIC_API_URL` w `apps/mobile/.env` na adres hosta backendu (LAN lub publiczny tunnel).

Emulator Android (API z hosta):

```bash
pnpm --filter mobile start:emu
```

## API Endpoints (v1)

Public:

- `GET /health`
- `GET /ready`
- `GET /auth/status`
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/google/start`
- `GET /auth/google/callback`
- `POST /auth/google/complete`

Protected (Bearer JWT):

- `GET /auth/me`
- `PATCH /auth/profile`
- `GET/POST/PATCH/DELETE /categories`
- `GET/POST/PATCH/DELETE /entries`
- `GET/POST/PATCH/DELETE /recurring-rules`
- `POST /recurring-rules/:id/generate`
- `GET/POST/PATCH /budgets/:yearMonth`
- `GET/POST/PATCH/DELETE /wishlist`
- `GET/POST/PATCH/DELETE /scenarios`
- `GET/PATCH /user-settings`
- `GET /onboarding/status`
- `PATCH /onboarding/step`
- `POST /onboarding/complete`
- `GET /dashboard/summary?yearMonth=YYYY-MM`

## Backup i restore

Backup dzienny (retencja 14 dni):

```bash
./scripts/backup/backup.sh
```

Restore:

```bash
./scripts/backup/restore.sh backups/saldia_YYYY-MM-DD_HH-MM-SS.sql.gz
```

Cron (przykład, codziennie 02:30):

```bash
30 2 * * * cd /path/to/saldia && ./scripts/backup/backup.sh >> backups/backup.log 2>&1
```

## Tryb dev-local i dev-lan

- `dev-local`: `NEXT_PUBLIC_API_URL=http://localhost:4000`
- `dev-lan`: `EXPO_PUBLIC_API_URL=http://<LAN_IP_HOSTA>:4000`

## Testy

Na start dodane testy jednostkowe dla:

- agregacji dashboardu
- wyliczania kolejnych terminów dla opłat cyklicznych

Uruchomienie:

```bash
pnpm --filter api test
```
