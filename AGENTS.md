# AGENTS.md

## Контекст проекта

В рабочей папке находится backend проекта Beatris — веб-приложения медицинского центра.

Текущая цель проекта: поддерживать согласованность между:

- OpenAPI-контрактом;
- SQL-структурой базы данных;
- FastAPI backend;
- миграциями Alembic;
- тестовыми seed-данными;
- дальнейшей документацией и будущим frontend.

Проект уже перешёл от проектирования БД к рабочему backend.

## Главный источник истины

Главный контракт API — файл:

```text
C:/Users/Ильяз/Downloads/openapi.yaml
```

Рабочая SQL-схема для текущей реализации:

```text
SQL_Beatrice_simple.sql
```

Если OpenAPI, SQL и старые документы расходятся, приоритет такой:

1. `openapi.yaml`;
2. `SQL_Beatrice_simple.sql`;
3. текущие SQLAlchemy-модели в `app/models.py`;
4. старая документация.

Файлы в `C:/Users/Ильяз/Downloads` не изменять без прямой просьбы пользователя.

## Текущий backend

Backend реализован на:

- Python;
- FastAPI;
- Pydantic;
- SQLAlchemy ORM;
- Alembic;
- MySQL через `pymysql`;
- JWT access/refresh токены на стандартной библиотеке Python;
- PBKDF2-SHA256 для паролей.

Основная структура:

```text
app/
  api/
    deps.py
    routes/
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
  repositories.py
  schemas.py
  seed.py
  serializers.py
```

`app/api/routes/admin.py` сейчас большой. Это допустимо для текущего этапа, но позже его желательно разделить по модулям.

## Состояние OpenAPI-сверки

Последняя сверка backend с `openapi.yaml`:

```text
expected: 48
current: 73
common: 48
missing: 0
extra: 25
schema_issues: 0
```

Это означает:

- все 48 маршрутов из OpenAPI реализованы;
- отсутствующих OpenAPI-маршрутов нет;
- 25 extra routes — это расширенные маршруты админки, добавленные сверх OpenAPI;
- ключевые схемы совпадают по полям и required-полям.

Extra routes не удалять автоматически: они нужны для расширенной backend-админки.

## Реализованные модули API

Публичные и пользовательские маршруты по OpenAPI:

- `clinic-info`;
- `auth`;
- `users/me`;
- `service-categories`;
- `services`;
- `specialists`;
- `appointments`;
- `product-categories`;
- `products`;
- `wishlist`;
- `cart`;
- `orders`;
- `recommendations`;
- `doctor/schedule`;
- `doctor/appointments`.

Админские маршруты:

- `admin/clinic-info`;
- `admin/users`;
- `admin/services`;
- `admin/specialists`;
- `admin/products`;
- `admin/product-categories`;
- `admin/appointments`;
- `admin/orders`;
- `admin/doctor-schedule`;
- `admin/recommendations`.

Все маршруты `admin/*` защищены через `require_admin`.

Маршруты `doctor/*` и публичный `POST /recommendations` защищены ролью `doctor`.

## Авторизация

Роли пользователей:

```text
patient
doctor
admin
```

Текущий dev-admin из seed:

```text
phone: +77000000000
password: admin12345
role: admin
```

Access token передаётся через:

```text
Authorization: Bearer <accessToken>
```

Refresh token хранится в HttpOnly cookie:

```text
refreshToken
```

## База данных и миграции

Текущая миграция:

```text
alembic/versions/20260511_0001_initial_simple_schema.py
```

Последнее проверенное состояние:

```text
alembic current -> 20260511_0001 (head)
alembic heads   -> 20260511_0001 (head)
```

Структура БД сейчас не менялась при добавлении маршрутов, поэтому новые миграции для последних backend-изменений не нужны.

Если меняется SQL-структура, нужно:

1. обновить SQLAlchemy-модели;
2. создать новую Alembic-миграцию;
3. сверить с OpenAPI;
4. при необходимости обновить документацию и маппинг.

## Локальные настройки

Настройки берутся из:

```text
.env
```

`.env` не коммитить и не перезаписывать без просьбы пользователя.

Текущая база — существующая MySQL БД `beatris`. Не создавать и не удалять БД без прямого разрешения пользователя.

## Запуск backend

Из корня проекта:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Успешный запуск выглядит так:

```text
Uvicorn running on http://127.0.0.1:8000
```

Swagger:

```text
http://127.0.0.1:8000/docs
```

OpenAPI JSON:

```text
http://127.0.0.1:8000/openapi.json
```

Если сервер запускается через обычную команду выше, но не запускается фоном через PowerShell, это не ошибка FastAPI. Ранее была ошибка PowerShell:

```text
Start-Process : Элемент уже добавлен. Ключ в словаре: "Path" Добавляемый ключ: 'PATH'
```

Она связана со способом фонового запуска, а не с проектом.

## Проверки

Перед завершением backend-изменений выполнять:

```powershell
.\.venv\Scripts\python.exe -m compileall app alembic
.\.venv\Scripts\alembic.exe current
.\.venv\Scripts\alembic.exe heads
```

Для сверки маршрутов с OpenAPI использовать сравнение:

- expected из `C:/Users/Ильяз/Downloads/openapi.yaml`;
- current из `app.openapi()`;
- учитывать, что в OpenAPI `/api/v1` задан через `servers`, а FastAPI возвращает полный prefix.

Целевое состояние:

```text
missing: 0
schema_issues: 0
```

## Seed

Seed-файл:

```text
app/seed.py
```

Seed содержит:

- dev-admin;
- категории услуг;
- услуги;
- специалистов;
- связи `specialist_services`;
- расписание;
- одну тестовую запись.

Если smoke-тесты временно трогают `specialist_services`, после них восстановить стандартные seed-связи.

## Важные правила разработки

- Не переходить к frontend, пока пользователь явно не попросит.
- Не подключать `admin.js` к API без отдельного решения.
- Не добавлять CORS заранее без необходимости frontend-интеграции.
- Не удалять реальные данные из MySQL без прямого подтверждения.
- Для удаления услуг, специалистов, товаров и расписания использовать мягкое отключение:
  - `services.is_active = false`;
  - `specialists.is_active = false`;
  - `products.is_active = false`;
  - `doctor_schedule.is_available = false`.
- Заказы не удалять как обычный CRUD: они являются историей операции.
- При работе с файлами использовать `apply_patch` для ручных правок.
- Не перезаписывать исходники в `Downloads`.

## Что сделано

Завершено:

1. SQLAlchemy-модели под `SQL_Beatrice_simple.sql`.
2. Alembic-миграция и применение миграции.
3. JWT-auth, register/login/refresh/logout/me.
4. Публичные каталоги услуг, специалистов и товаров.
5. Онлайн-запись и свободные слоты.
6. Пользовательский профиль.
7. Wishlist.
8. Cart.
9. Orders + payment stub.
10. Recommendations.
11. Doctor routes.
12. Admin routes.
13. OpenAPI-сверка: `missing 0`.
14. Проверка запуска `uvicorn`: проект стартует обычной командой.

## Что остаётся по ближайшему плану

Перед frontend:

1. Запустить backend из VS Code и убедиться, что `/docs` открывается.
2. Пройти несколько ручных сценариев в Swagger:
   - login admin;
   - login patient;
   - cart -> order -> payment;
   - appointments available-slots -> create appointment;
   - doctor recommendation.
3. При необходимости оформить smoke-тесты в `tests/`.
4. После этого можно обсуждать frontend-подключение.

Не начинать документацию или frontend, если пользователь просит именно запуск и проверку проекта.

## Язык общения

Пользователь общается на русском языке.

Ответы, пояснения, комментарии к запуску и документация должны быть на русском, если пользователь явно не попросил иначе.

Тон — спокойный, практичный, без лишней канцелярщины.
