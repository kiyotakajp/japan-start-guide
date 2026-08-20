# Japan Start Guide

Многоязычный сайт для студентов, переезжающих в Японию, и путешественников. Версия 2.0 добавляет настоящий личный кабинет с серверной авторизацией и PostgreSQL.

## Возможности

- страницы о переезде, учёбе, работе, путешествиях и услугах;
- интерфейс на русском, английском и японском;
- классическая регистрация по email и паролю с обязательным подтверждением почты;
- повторная отправка письма и безопасное восстановление забытого пароля;
- вход через защищённую серверную сессию;
- несколько финансовых планов в JPY, RUB, USD или EUR;
- доходы, расходы, накопления, цель и прогресс;
- сохранённые школы, города, места и варианты обучения;
- личный чек-лист со сроками;
- перенос прежних сохранений из `localStorage` в аккаунт;
- PostgreSQL, миграции, Docker и production-настройки безопасности.

## Быстрый запуск для разработки

Требуются Node.js 22+ и PostgreSQL 16+.

Для проверки писем также нужен SMTP-аккаунт. Без него приложение запускается в development, но завершить регистрацию и восстановление пароля нельзя.

```bash
cp .env.example .env
pnpm install
pnpm db:migrate
pnpm dev
```

Откройте `http://localhost:3000`. Статические HTML-файлы нельзя открывать напрямую через `file://`: кабинету нужен API.

## Запуск через Docker

Создайте `.env` рядом с `compose.yaml`:

```dotenv
APP_ORIGIN=https://example.com
POSTGRES_PASSWORD=очень-длинный-случайный-пароль
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=пользователь-smtp
SMTP_PASS=<пароль-smtp>
MAIL_FROM=Japan Start Guide <no-reply@example.com>
```

Затем:

```bash
docker compose up -d --build
```

Приложение слушает только `127.0.0.1:3000`; перед ним нужен HTTPS reverse proxy. Миграции применяются автоматически при запуске. В production приложение проверяет SMTP при старте и не запускается с неполными почтовыми настройками.

## Команды

```bash
pnpm run check:js
pnpm test
pnpm db:migrate
pnpm start
```

## Структура

```text
assets/                 CSS, JavaScript и изображения
db/migrations/          версионируемая схема PostgreSQL
deploy/                 пример reverse proxy
docs/                   развёртывание и модель безопасности
server/                 Express API, сессии и миграции
test/                   проверки security-контролей
account.html            личный кабинет
compose.yaml            приложение + PostgreSQL
Dockerfile              production-образ без root-доступа
```

Подробный production-чек-лист находится в [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), реализованные меры и ограничения — в [SECURITY.md](SECURITY.md).

Пошаговый бесплатный вариант на Render + Neon + Brevo описан в [docs/FREE_HOSTING.md](docs/FREE_HOSTING.md). Готовая конфигурация находится в `render.yaml`; секреты в неё не записываются.
