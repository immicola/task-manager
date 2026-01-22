# CRM API Task Manager

REST API для управления задачами и комментариями в CRM-системе. Реализовано на NestJS с использованием PostgreSQL и JWT авторизацией.

## Технологии

- **Node.js** — Runtime
- **NestJS** — Framework
- **TypeORM** — ORM для работы с БД
- **PostgreSQL** — База данных
- **TypeScript** — Язык программирования
- **Passport JWT** — Авторизация
- **bcrypt** — Хеширование паролей

## Требования

- Node.js 18+
- Docker & Docker Compose
- npm

## Запуск проекта

### 1. Клонируй репозиторий
```bash
git clone https://github.com/immicola/task-manager.git
cd task-manager
```

### 2. Установи зависимости
```bash
npm install
```

### 3. Поднимите PostgreSQL контейнер
```bash
docker-compose up -d
```

### 4. Создай файл `.env` (если его нет)
```bash
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=admin
DB_PASSWORD=root
DB_NAME=crm_db
JWT_SECRET=superSecretKey123
```

### 5. Запусти приложение
```bash
npm run start:dev
```

Приложение будет доступно на `http://localhost:3000`

## API Эндпоинты

### Авторизация

**POST /auth/register**
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```

**POST /auth/login**
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```
Возвращает токен в `access_token`. Используй его для защищённых операций:
```bash
-H "Authorization: Bearer YOUR_TOKEN"
```

### Пользователи

**POST /users** — Создать пользователя
```bash
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"email":"newuser@example.com","password":"password123"}'
```

**GET /users** — Получить всех пользователей
```bash
curl http://localhost:3000/users
```

**GET /users/:id** — Получить пользователя по ID
```bash
curl http://localhost:3000/users/1c0b7069-460f-4d05-afa1-4b3f59344feb
```

**PATCH /users/:id** — Редактировать пользователя
```bash
curl -X PATCH http://localhost:3000/users/:id \
  -H "Content-Type: application/json" \
  -d '{"email":"newemail@example.com"}'
```

**DELETE /users/:id** — Удалить пользователя
```bash
curl -X DELETE http://localhost:3000/users/:id
```

### Задачи

**POST /tasks** — Создать задачу (требуется авторизация)
```bash
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"description":"My important task"}'
```

**GET /tasks** — Получить все задачи (отсортированы по дате, новые первыми)
```bash
curl http://localhost:3000/tasks
```

**GET /tasks/:id** — Получить задачу по ID с комментариями
```bash
curl http://localhost:3000/tasks/50fad7d8-6f2b-4f38-ad19-cab44cc91aac
```

**PATCH /tasks/:id** — Редактировать задачу (только создатель)
```bash
curl -X PATCH http://localhost:3000/tasks/:id \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"description":"Updated task description"}'
```

**DELETE /tasks/:id** — Удалить задачу (только создатель)
```bash
curl -X DELETE http://localhost:3000/tasks/:id \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Комментарии

**POST /comments** — Создать комментарий (требуется авторизация)
```bash
curl -X POST http://localhost:3000/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"text":"Great task!","task_id":"50fad7d8-6f2b-4f38-ad19-cab44cc91aac"}'
```

**GET /comments?task_id=xxx** — Получить комментарии к задаче (отсортированы по дате)
```bash
curl http://localhost:3000/comments?task_id=50fad7d8-6f2b-4f38-ad19-cab44cc91aac
```

**GET /comments/:id** — Получить комментарий по ID
```bash
curl http://localhost:3000/comments/64abc66c-27f0-44d5-9754-74fc942fa25d
```

**PATCH /comments/:id** — Редактировать комментарий (только автор)
```bash
curl -X PATCH http://localhost:3000/comments/:id \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"text":"Updated comment"}'
```

**DELETE /comments/:id** — Удалить комментарий (только автор)
```bash
curl -X DELETE http://localhost:3000/comments/:id \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Аргументация дизайн-решений

### 1. Структура БД — Нормализация вместо денормализации

**Что требовалось в ТЗ:**
- Users содержит поле `task_id` (один ко многим?)
- Tasks содержит поле `comment` (строка, а не сущность)

**Как сделали:**
- Убрали `task_id` из Users, создали правильную связь `One-to-Many` (один пользователь → много задач)
- Вместо строкового поля `comment` в Tasks создали отдельную сущность `Comment` с связью `One-to-Many` (одна задача → много комментариев)

**Почему:**
- Правильная нормализация предотвращает дублирование данных и облегчает масштабирование
- Отдельная сущность Comment позволяет хранить метаданные (автор, дата создания, редактирования)
- Соответствует бизнес-правилу: "комментарий может быть привязан только к одной задаче"

### 2. Сортировка

**Реализовано:**
```typescript
order: { created_at: 'DESC' }
```

**Где применено:**
- Tasks: сортируются по дате создания (новые первыми)
- Comments: сортируются по дате создания (новые первыми)

**Почему DESC:** Обычно пользователей интересуют самые новые события

### 3. Безопасность и авторизация

**JWT токены:**
- Выданы на 24 часа (`signOptions: { expiresIn: '24h' }`)
- Извлекаются из заголовка `Authorization: Bearer <token>`
- Валидируются в стратегии `JwtStrategy`

**Защита данных:**
- Пароли хешируются bcrypt с солью 10 (`bcrypt.hash(password, 10)`)
- Только создатель может редактировать/удалять свои задачи и комментарии
- Проверка авторства в Services: `if (task.user.id !== user.id) throw new Error(...)`

**Проблема в ответах API:** Пароли попадают в JSON ответ. В продакшене нужно исключить поле `password` при сериализации пользователя.

### 4. Валидация данных (DTO)

**Использовано:**
- `class-validator` для проверки входных данных
- `@IsNotEmpty()` — поле обязательно
- `@Length(1, 1000)` — текст комментария/описания от 1 до 1000 символов
- `@IsEmail()` — email должен быть валидным
- `@MinLength(6)` — пароль минимум 6 символов
- `@IsUUID()` — ID должен быть UUID

### 5. Связи между сущностями

```
User (1) ──← (Many) Task
  ↓
  └─ (1) ──← (Many) Comment

Task (1) ──← (Many) Comment
```

**Cascade Delete:** При удалении задачи автоматически удаляются все её комментарии:
```typescript
@ManyToOne(() => Task, (task) => task.comments, { onDelete: 'CASCADE' })
```

### 6. Docker Compose

Используется для локальной разработки. PostgreSQL поднимается в контейнере с:
- Пользователь: `admin`
- Пароль: `root`
- База: `crm_db`
- Порт: `5432`

Данные сохраняются в volume `pgdata`

## Структура проекта

```
src/
├── auth/              # Авторизация (JWT, стратегии)
│   ├── strategies/    # Passport стратегии
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   └── auth.module.ts
├── users/             # Пользователи
│   ├── entities/
│   ├── dto/
│   ├── users.controller.ts
│   ├── users.service.ts
│   └── users.module.ts
├── tasks/             # Задачи
│   ├── entities/
│   ├── dto/
│   ├── tasks.controller.ts
│   ├── tasks.service.ts
│   └── tasks.module.ts
├── comments/          # Комментарии
│   ├── entities/
│   ├── dto/
│   ├── comments.controller.ts
│   ├── comments.service.ts
│   └── comments.module.ts
└── app.module.ts      # Главный модуль
```

## Примеры использования

### Полный цикл

```bash
# 1. Регистрация
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# 2. Логин (получаешь токен)
TOKEN=$(curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}' \
  | jq -r '.access_token')

# 3. Создание задачи
TASK_ID=$(curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"description":"My first task"}' \
  | jq -r '.id')

# 4. Создание комментария к задаче
curl -X POST http://localhost:3000/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"text\":\"Great task!\",\"task_id\":\"$TASK_ID\"}"

# 5. Получение всех комментариев к задаче
curl http://localhost:3000/comments?task_id=$TASK_ID
```

## Тестирование

```bash
# Unit тесты
npm run test

# E2E тесты
npm run test:e2e

# Coverage
npm run test:cov
```

## Будущие улучшения (будет плюсом)

- [ ] Swagger/OpenAPI документация (`@nestjs/swagger`)
- [ ] Refresh токены для безопасной смены access токена
- [ ] Rate limiting для защиты от DDoS
- [ ] Логирование (Winston)
- [ ] Более детальная валидация ошибок
- [ ] Исключение password из JSON ответов (Serialization)
- [ ] Интеграционные тесты с БД
