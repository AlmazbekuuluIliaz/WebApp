# AGENTS.md

## 1. Назначение

Этот файл описывает правила работы с проектом Beatris для Codex/агентов.

Главная задача агента — продолжать backend-разработку без потери уже согласованной логики:

- не ломать соответствие между OpenAPI, SQL-схемой и backend;
- не переходить к frontend без прямой просьбы пользователя;
- не пересоздавать базу данных и не удалять реальные данные без подтверждения;
- отвечать и пояснять на русском языке.

## 2. Текущий этап проекта

Проект Beatris — backend веб-приложения медицинского центра.

Состояние на текущий момент:

| Блок | Состояние |
| --- | --- |
| Проектирование БД | выполнено |
| SQL-схема | согласована с OpenAPI |
| FastAPI backend | реализован основной каркас и маршруты |
| Alembic | создана начальная миграция |
| Seed-данные | подготовлены |
| Сверка с OpenAPI | `missing 0`, `schema_issues 0` |
| Текущий фокус | запуск backend и ручная проверка через Swagger |
| Frontend | пока не начинать |

Ближайшая цель — запустить backend локально, открыть `/docs` и пройти основные сценарии API.

## 3. Источник истины

Главный контракт API:

```text
C:/Users/Ильяз/Downloads/openapi.yaml
```

Рабочая SQL-схема:

```text
SQL_Beatrice_simple.sql
```

При расхождении источников использовать такой приоритет:

1. `openapi.yaml`;
2. `SQL_Beatrice_simple.sql`;
3. текущие SQLAlchemy-модели и маршруты backend;
4. старая документация и исходные материалы.

Файлы в `C:/Users/Ильяз/Downloads` не изменять без прямой просьбы пользователя.

## 4. Технологический стек

| Область | Используется |
| --- | --- |
| Web framework | FastAPI |
| Data validation | Pydantic |
| ORM | SQLAlchemy |
| Миграции | Alembic |
| База данных | MySQL |
| Драйвер MySQL | `pymysql` |
| Авторизация | JWT access/refresh tokens |
| Хеширование паролей | PBKDF2-SHA256 |
| Конфигурация | `.env` |

Тезис для описания проекта корректен:

```text
Серверная часть разработана с использованием Python и фреймворка FastAPI.
Для описания структур данных и проверки используется Pydantic.
Взаимодействие с базой данных осуществляется с помощью SQLAlchemy ORM.
Управление миграциями реализовано с использованием Alembic.
```

## 5. Структура backend

Основная структура проекта:

```text
app/
  api/
    deps.py
    routers/
      __init__.py
      admin.py
      appointments.py
      auth.py
      cart.py
      clinic.py
      doctor.py
      orders.py
      products.py
      recommendations.py
      services.py
      specialists.py
      users.py
      wishlist.py
  core/
    config.py
    database.py
    security.py
  appointment_slots.py
  main.py
  models.py
  schemas.py
  seed.py
alembic/
  versions/
requirements.txt
alembic.ini
```

Пояснения:

- `app/api/routers/` — HTTP-маршруты по модулям.
- `app/api/deps.py` — общие зависимости FastAPI: подключение БД, текущий пользователь, проверка ролей.
- `app/core/` — настройки, подключение к БД и security-логика.
- `app/models.py` — SQLAlchemy-модели.
- `app/schemas.py` — Pydantic-схемы для запросов и ответов.
- `app/seed.py` — стартовые тестовые данные.
- `admin.py` сейчас может быть крупным файлом; разделять его стоит позже, когда запуск и проверка backend будут завершены.

## 6. Реализованные API-модули

| Модуль | Основные маршруты | Статус |
| --- | --- | --- |
| Информация о клинике | `/clinic-info` | реализовано |
| Авторизация | `/auth/login`, `/auth/register`, refresh | реализовано |
| Профиль пользователя | `/users/me` | реализовано |
| Категории услуг | `/service-categories` | реализовано |
| Услуги | `/services` | реализовано |
| Специалисты | `/specialists` | реализовано |
| Записи на приём | `/appointments` | реализовано |
| Категории товаров | `/product-categories` | реализовано |
| Товары | `/products` | реализовано |
| Избранное | `/wishlist` | реализовано |
| Корзина | `/cart` | реализовано |
| Заказы | `/orders` | реализовано |
| Оплата | payment stub в заказах | реализовано |
| Рекомендации врача | `/recommendations` | реализовано |
| Кабинет врача | `/doctor/schedule`, `/doctor/appointments` | реализовано |
| Админка | `/admin/...` | реализовано |

Сверка с OpenAPI:

```text
expected: 48
current: 73
common: 48
missing: 0
extra: 25
schema_issues: 0
```

`extra: 25` — это дополнительные backend-маршруты, в основном для админки. Не удалять их только из-за того, что их нет в OpenAPI. (С момента той сверки добавлены ещё несколько админских маршрутов: `GET/POST /admin/service-categories`, жёсткое удаление `DELETE /admin/services/{id}/hard` и `/admin/specialists/{id}/hard` — счётчик `extra` фактически выше.)

### Намеренные расхождения по полям

Все пути и обязательные поля контракта реализованы. Перечисленные ниже отличия — осознанные; backend почти везде принимает/отдаёт **больше**, чем контракт. `openapi.yaml` при этом не меняем (внешний файл).

| Схема | Отличие | Тип |
| --- | --- | --- |
| `Recommendation` (ответ) | `patientId` стал необязательным/nullable (в OpenAPI — required, non-null); добавлены `patientName`, `patientPhone` | фича «гостевого пациента» |
| `CreateRecommendationRequest` | `patientId` необязателен (в OpenAPI required) | та же фича |
| `CreateServiceRequest` / `UpdateServiceRequest` | добавлено поле `isActive` (нет в `ServiceUpsertRequest`) | расширение |
| `CreateProductRequest` / `UpdateProductRequest` | добавлено поле `isActive` | расширение |
| `CreateSpecialistRequest` / `UpdateSpecialistRequest` | добавлены `userId` и `isActive` | расширение |
| `Order` (ответ) | добавлены `recipientName`, `recipientPhone` (нет в OpenAPI `Order`) | расширение |
| PATCH услуг/товаров/специалистов | частичное обновление (все поля опциональны); в OpenAPI один `*UpsertRequest` с required-полями | семантика PATCH |
| `PaymentCreateResponse.expiresAt` | всегда возвращается (в OpenAPI опционально) | строже в нашу пользу |

Единственное место, где backend даёт меньше гарантий, чем контракт, — `Recommendation.patientId` может прийти `null` (гостевой пациент без аккаунта; имя/телефон тогда берутся из связанной записи на приём). Связано с миграцией `20260527_0001` (`recommendations.patient_id` → nullable).

## 7. Админка

Админ входит через обычный маршрут авторизации.

Типовой сценарий:

1. `POST /auth/login`;
2. backend возвращает access token;
3. token содержит пользователя с ролью `admin`;
4. Swagger или frontend отправляет token в `Authorization: Bearer ...`;
5. маршруты `/admin/...` проверяют роль через зависимости.

Dev-admin для локальной проверки:

```text
phone: +77000000000
password: admin12345
role: admin
```

Админские области:

- информация о клинике;
- пользователи;
- услуги;
- специалисты;
- товары;
- категории товаров;
- записи на приём;
- заказы;
- расписание врачей;
- рекомендации.

Правила удаления:

- услуги — soft delete через `is_active = false`;
- специалисты — soft delete через `is_active = false`;
- товары — soft delete через `is_active = false`;
- расписание врача — soft delete через `is_available = false`;
- заказы не удалять как обычный CRUD-объект.

## 8. Роли и статусы

Роли пользователей:

```text
patient
doctor
admin
```

Статусы записей на приём:

```text
pending
confirmed
completed
cancelled
```

Статусы заказа:

```text
created
paid
processing
delivered
cancelled
```

Статусы оплаты:

```text
pending
paid
failed
refunded
```

Эти значения должны совпадать с OpenAPI.

## 9. База данных

Правила схемы:

- идентификаторы сущностей — UUID-строки `CHAR(36)`;
- SQL-поля — `snake_case`;
- JSON-поля API — `camelCase`;
- реальные связи оформляются внешними ключами;
- связи многие-ко-многим оформляются промежуточными таблицами;
- денежные значения — `DECIMAL(10,2)`;
- вложенные API-объекты собираются backend-ом через SQL-связи, а не хранятся как JSON.

Важные связи:

- `Service.category` собирается через `services` и `service_categories`;
- `Appointment.service` собирается через `appointments` и `services`;
- `Appointment.specialist` собирается через `appointments` и `specialists`;
- `Product.category` собирается через `products` и `product_categories`;
- `Cart.items` собирается через `cart_items` и `products`;
- `Cart.totalPrice` считается по сумме `cart_items.subtotal`;
- `Order.items` собирается через `order_items`;
- `Recommendation.productIds` собирается через `recommendation_products`.

## 10. Маппинг SQL -> JSON

Backend должен преобразовывать SQL-поля в JSON-поля OpenAPI.

Примеры:

| SQL | JSON |
| --- | --- |
| `users.full_name` | `fullName` |
| `users.created_at` | `createdAt` |
| `services.duration_minutes` | `durationMinutes` |
| `services.image_url` | `imageUrl` |
| `appointments.patient_name` | `patientName` |
| `appointments.appointment_date` | `date` |
| `appointments.appointment_time` | `time` |
| `orders.total_price` | `totalPrice` |
| `orders.payment_status` | `paymentStatus` |
| `orders.order_status` | `orderStatus` |

При добавлении новых ответов API сначала проверить OpenAPI-схему, затем Pydantic-схему, затем SQLAlchemy-модель.

## 11. Alembic и миграции

Текущая миграция:

```text
alembic/versions/20260511_0001_initial_simple_schema.py
```

Текущий head:

```text
20260511_0001 (head)
```

Правила:

- не создавать новую БД без прямого разрешения пользователя;
- не удалять существующую БД без прямого разрешения пользователя;
- не выполнять разрушительные SQL-команды без подтверждения;
- при изменении моделей добавлять Alembic-миграцию;
- после миграции проверять `current` и `heads`.

Команды:

```powershell
.\.venv\Scripts\alembic.exe current
.\.venv\Scripts\alembic.exe heads
.\.venv\Scripts\alembic.exe upgrade head
```

## 12. Запуск backend

Запуск из корня проекта:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Swagger:

```text
http://127.0.0.1:8000/docs
```

OpenAPI JSON:

```text
http://127.0.0.1:8000/openapi.json
```

Если `Start-Process` в PowerShell падает с ошибкой про ключ `Path/PATH`, это проблема фонового запуска через PowerShell, а не ошибка FastAPI. Обычный foreground-запуск через `python -m uvicorn` уже проверялся и стартовал.

## 13. Проверки

Базовая проверка Python:

```powershell
.\.venv\Scripts\python.exe -m compileall app alembic
```

Проверка Alembic:

```powershell
.\.venv\Scripts\alembic.exe current
.\.venv\Scripts\alembic.exe heads
```

Ручные сценарии для Swagger:

1. login admin;
2. login patient;
3. получение `/users/me`;
4. список услуг и специалистов;
5. available slots -> create appointment;
6. doctor schedule -> doctor appointments;
7. wishlist add/delete;
8. cart add/update;
9. order create -> payment stub;
10. doctor recommendation -> patient recommendations.

Последний smoke-тест проходил успешно по этим сценариям. После cleanup были восстановлены seed-связи `specialist_services`.

## 14. Seed-данные

Файл:

```text
app/seed.py
```

Содержит:

- dev-admin;
- категории услуг;
- услуги;
- специалистов;
- связи `specialist_services`;
- расписание специалистов;
- тестовую запись.

Если тесты или ручные проверки затрагивают `specialist_services`, убедиться, что seed-связи восстановлены.

Ожидаемое восстановление seed-связей:

```text
restored_seed_links 4
specialist_services_count 4
```

## 15. Что уже сделано

1. SQLAlchemy-модели под `SQL_Beatrice_simple.sql`.
2. Начальная Alembic-миграция.
3. JWT-аутентификация.
4. Каталог услуг.
5. Каталог специалистов.
6. Каталог товаров.
7. Онлайн-запись.
8. Профиль пользователя.
9. Избранное.
10. Корзина.
11. Заказы и payment stub.
12. Рекомендации врача.
13. Кабинет врача.
14. Админские маршруты.
15. Сверка OpenAPI: `missing 0`, `schema_issues 0`.
16. Проверка запуска `uvicorn`: обычная команда стартует.

## 16. Ближайший план

Перед frontend:

1. Запустить backend из VS Code.
2. Открыть `http://127.0.0.1:8000/docs`.
3. Пройти ручные сценарии в Swagger.
4. Если появятся ошибки запуска — исправлять backend, `.env`, зависимости или миграции.
5. При необходимости оформить smoke-тесты в `tests/`.
6. Только после этого обсуждать frontend.

Не переходить к документации или frontend, если пользователь просит именно запуск и проверку проекта.

## 17. Правила работы агента

- Отвечать пользователю на русском языке.
- Не начинать frontend без прямой просьбы.
- Не создавать `admin.js` и другие frontend-файлы на текущем этапе.
- Не добавлять новые папки без необходимости или просьбы пользователя.
- Не изменять файлы в `C:/Users/Ильяз/Downloads` без прямой просьбы.
- Не удалять реальные данные из MySQL без подтверждения.
- Не пересоздавать БД, если она уже существует.
- Для ручных правок использовать `apply_patch`.
- При изменении SQL обновлять связанные модели, схемы, миграции и документацию.
- При изменении OpenAPI-предположений обновлять SQL-схему и backend.
- Сохранять спокойный, практичный тон без лишней канцелярщины.

## 18. Стиль учебной документации

Если пользователь просит текст для работы, писать не как обычную техническую справку, а в формальном стиле раздела ВКР/курсовой.

Предпочтительный формат:

```text
2.2 Проектирование схемы базы данных

Вводный абзац.

Спроектированная база данных состоит из следующих таблиц:
1. table_name – описание.
2. table_name – описание.

Рисунок N – Даталогическая схема базы данных ...

Таблица «ModelName» содержит ...
Таблица N – Описание таблицы «ModelName»

Наименование переменной | Тип данных | Пример данных | Комментарий
```

Если нужен `.docx`, можно создавать Word-файл из Markdown через OpenXML без установки дополнительных пакетов.
