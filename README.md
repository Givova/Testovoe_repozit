# Microservice Rabbit Telegram

## Стек

- Nest.js
- TypeScript
- RabbitMQ
- Redis
- Telegram Bot API
- Docker
- Docker Compose
- Swagger
- Jest
- amqplib
- ioredis
- Axios
- class-validator
- class-transformer

## Запуск Через Docker

1. Установить зависимости:

```bash
npm install
```

2. Создать `.env` из примера:

```bash
cp .env.example .env
```

Для PowerShell:

```powershell
Copy-Item .env.example .env
```

3. Заполнить Telegram-настройки в `.env`:

```env
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_DEFAULT_CHAT_ID=your_chat_id
```

4. Запустить контейнеры:

```bash
docker compose up --build
```

Или в фоне:

```bash
docker compose up -d --build
```

5. Проверить запущенные контейнеры:

```bash
docker ps
```

Должны быть запущены:

```text
producer-testovoe
consumer-testovoe
rabbitmq-testovoe
redis-testovoe
```

6. Остановить проект:

```bash
docker compose down
```

## Порты И Сервисы

- Producer API: `http://localhost:3000`
- Swagger: `http://localhost:3000/api/docs`
- RabbitMQ Management UI: `http://localhost:15673`
- RabbitMQ AMQP: `localhost:5673`
- Redis: `localhost:6380`

Данные для входа в RabbitMQ Management UI:

```text
login: guest
password: guest
```

Контейнеры:

- `producer-testovoe` - HTTP API для публикации событий.
- `consumer-testovoe` - воркер, который читает очередь и отправляет уведомления в Telegram.
- `rabbitmq-testovoe` - брокер сообщений.
- `redis-testovoe` - хранилище обработанных `eventId`.

## Очереди RabbitMQ

Exchange и очереди:

- `notifications.exchange` - основной exchange для событий.
- `notifications.queue` - основная очередь уведомлений.
- `notifications.retry.exchange` - exchange для повторной обработки.
- `notifications.retry.queue` - очередь повторной обработки.
- `notifications.dlx` - dead-letter exchange.
- `notifications.dlq` - очередь сообщений, которые не удалось обработать.

Consumer использует ручное подтверждение сообщений. После успешной обработки вызывается `ack`. Если обработка завершилась ошибкой, сообщение публикуется в retry queue. После превышения лимита попыток сообщение попадает в DLQ.

## Примеры Запросов И Ответов

Отправка уведомления с использованием `TELEGRAM_DEFAULT_CHAT_ID` из `.env`:

```bash
curl -X POST http://localhost:3000/notifications \
  -H "Content-Type: application/json" \
  -d "{\"message\":\"Тестовое уведомление\"}"
```

Отправка уведомления в конкретный чат:

```bash
curl -X POST http://localhost:3000/notifications \
  -H "Content-Type: application/json" \
  -d "{\"chatId\":\"123456789\",\"message\":\"Тестовое уведомление\"}"
```

Пример успешного ответа:

```json
{
  "eventId": "5f4f4dbb-21d0-44d4-bd4a-87dd39da3a92",
  "status": "queued"
}
```

`status: "queued"` означает, что Producer успешно принял запрос и поставил событие в RabbitMQ. Отправка в Telegram выполняется отдельно в Consumer.

Пример ошибки валидации:

```json
{
  "message": ["message should not be empty", "message must be a string"],
  "error": "Bad Request",
  "statusCode": 400
}
```

## Тесты

Запуск unit-тестов:

```bash
npm test
```

Запуск e2e-тестов:

```bash
npm run test:e2e
```

Проверка сборки:

```bash
npm run build
```

## Пример Работы
Пример работы бота в телеграмме:

<img width="619" height="835" alt="image" src="https://github.com/user-attachments/assets/e64a1efe-4c99-48a4-9b5f-090ffc5ac033" />

<!-- Скриншоты будут добавлены позже. -->
