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

## Роли пользователей

Система поддерживает две роли:

| Роль | Может создавать задачи | Может создавать комментарии |
|------|------------------------|---------------------------|
| **user** | ✅ Да | ❌ Нет |
| **author** | ✅ Да | ✅ Да |

## API Эндпоинты

### Авторизация

**POST /auth/register** — Регистрация (по умолчанию роль `user`)
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```

**POST /auth/register** — Регистрация как `author`
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"author@example.com","password":"password123","role":"author"}'
```

**POST /auth/login** — Логин (возвращает JWT токен)
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```

Ответ:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "1c0b7069-460f-4d05-afa1-4b3f59344feb",
    "email": "user@example.com",
    "role": "user",
    "created_at": "2026-01-22T01:09:11.534Z",
    "updated_at": "2026-01-22T01:09:11.534Z"
  }
}
```

### Пользователи

**POST /users** — Создать пользователя
```bash
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"email":"newuser@example.com","password":"password123","role":"author"}'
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

**POST /tasks** — Создать задачу (требуется авторизация, роль: `user` или `author`)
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

**PATCH /tasks/:id** — Редактировать задачу (только создатель, роль: `user` или `author`)
```bash
curl -X PATCH http://localhost:3000/tasks/:id \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"description":"Updated task description"}'
```

**DELETE /tasks/:id** — Удалить задачу (только создатель, роль: `user` или `author`)
```bash
curl -X DELETE http://localhost:3000/tasks/:id \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Комментарии

**POST /comments** — Создать комментарий (требуется авторизация, роль: **только `author`**)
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

**PATCH /comments/:id** — Редактировать комментарий (только автор, роль: **только `author`**)
```bash
curl -X PATCH http://localhost:3000/comments/:id \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"text":"Updated comment"}'
```

**DELETE /comments/:id** — Удалить комментарий (только автор, роль: **только `author`**)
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

### 2. Роли пользователей

**Реализовано:**
- Enum `UserRole` с двумя значениями: `author` и `user`
- Role-Based Access Control (RBAC) через `@Roles()` декоратор и `RolesGuard`

**Бизнес-логика:**
- `user` может создавать и редактировать только **задачи**
- `author` может создавать и редактировать **задачи** и **комментарии**
- Проверка роли происходит на уровне контроллера через `@UseGuards(AuthGuard('jwt'), RolesGuard)`

**Преимущества:**
- Разделение ответственности: авторы комментариев — это специальная роль
- Легко расширяется (можно добавить роль `admin`)
- Соответствует ТЗ: "комментарий может создавать только его пользователь"

### 3. Сортировка

**Реализовано:**
```typescript
order: { created_at: 'DESC' }
```

**Где применено:**
- Tasks: сортируются по дате создания (новые первыми)
- Comments: сортируются по дате создания (новые первыми)

**Почему DESC:** Обычно пользователей интересуют самые новые события

### 4. Безопасность и авторизация

**JWT токены:**
- Выданы на 24 часа (`signOptions: { expiresIn: '24h' }`)
- Извлекаются из заголовка `Authorization: Bearer <token>`
- Валидируются в стратегии `JwtStrategy`

**Защита данных:**
- Пароли хешируются bcrypt с солью 10 (`bcrypt.hash(password, 10)`)
- Только создатель может редактировать/удалять свои задачи и комментарии
- Проверка авторства в Services: `if (task.user.id !== user.id) throw new Error(...)`
- Role-based проверка на уровне контроллера (перед попаданием в service)

### 5. Валидация данных (DTO)

**Использовано:**
- `class-validator` для проверки входных данных
- `@IsNotEmpty()` — поле обязательно
- `@Length(1, 1000)` — текст комментария/описания от 1 до 1000 символов
- `@IsEmail()` — email должен быть валидным
- `@MinLength(6)` — пароль минимум 6 символов
- `@IsEnum()` — роль может быть только `author` или `user`
- `@IsUUID()` — ID должен быть UUID

### 6. Связи между сущностями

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

### 7. Docker Compose

Используется для локальной разработки. PostgreSQL поднимается в контейнере с:
- Пользователь: `admin`
- Пароль: `root`
- База: `crm_db`
- Порт: `5432`

Данные сохраняются в volume `pgdata`

## Структура проекта

```
src/
├── auth/                    # Авторизация (JWT, стратегии, гварды)
│   ├── strategies/
│   │   └── jwt.strategy.ts
│   ├── guards/
│   │   └── roles.guard.ts
│   ├── decorators/
│   │   └── roles.decorator.ts
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   └── auth.module.ts
├── users/                   # Пользователи
│   ├── entities/
│   │   └── user.entity.ts
│   ├── dto/
│   │   ├── create-user.dto.ts
│   │   └── update-user.dto.ts
│   ├── users.controller.ts
│   ├── users.service.ts
│   └── users.module.ts
├── tasks/                   # Задачи
│   ├── entities/
│   │   └── task.entity.ts
│   ├── dto/
│   │   ├── create-task.dto.ts
│   │   └── update-task.dto.ts
│   ├── tasks.controller.ts
│   ├── tasks.service.ts
│   └── tasks.module.ts
├── comments/                # Комментарии
│   ├── entities/
│   │   └── comment.entity.ts
│   ├── dto/
│   │   ├── create-comment.dto.ts
│   │   └── update-comment.dto.ts
│   ├── comments.controller.ts
│   ├── comments.service.ts
│   └── comments.module.ts
└── app.module.ts            # Главный модуль
```

## Примеры использования

### Полный цикл (user регистрирует и создает задачу)

```bash
# 1. Регистрация как user
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# 2. Логин (получаешь токен)
TOKEN=$(curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}' \
  | jq -r '.access_token')

# 3. Создание задачи (user может)
TASK_ID=$(curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"description":"My first task"}' \
  | jq -r '.id')

# 4. Попытка создать комментарий (user НЕ может, нужна роль author)
curl -X POST http://localhost:3000/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"text\":\"Great task!\",\"task_id\":\"$TASK_ID\"}"
# Ответ: 403 Forbidden
```

### Полный цикл (author регистрирует и создает задачу и комментарий)

```bash
# 1. Регистрация как author
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"author@example.com","password":"password123","role":"author"}'

# 2. Логин
AUTHOR_TOKEN=$(curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"author@example.com","password":"password123"}' \
  | jq -r '.access_token')

# 3. Создание задачи
TASK_ID=$(curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $AUTHOR_TOKEN" \
  -d '{"description":"Important task"}' \
  | jq -r '.id')

# 4. Создание комментария (author может)
curl -X POST http://localhost:3000/comments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $AUTHOR_TOKEN" \
  -d "{\"text\":\"This is my comment\",\"task_id\":\"$TASK_ID\"}"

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
- [ ] E2E тесты с реальной БД
