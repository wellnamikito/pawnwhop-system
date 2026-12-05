# Pawnhop

Pawnhop — клиент-серверная информационная система для городского реестра
ломбардов. Приложение ведёт сведения о ломбардах, владельцах, клиентах,
ссудах и предметах залога; формирует отчёты и разграничивает доступ на уровне
интерфейса, REST API и PostgreSQL.

## Возможности

- ведение реестров ломбардов, владельцев, клиентов, сотрудников и справочников;
- оформление и сопровождение ссуд с несколькими предметами залога;
- ролевые отчёты, диаграммы и экспорт результатов в XLSX;
- редактирование данных клиента через контролируемое представление PostgreSQL;
- разграничение доступа ролями PostgreSQL и политиками Row-Level Security;
- назначение рабочих областей пользователям через интерфейс регистратора;
- лабораторные копии данных для демонстрации RANGE- и LIST-партиционирования;
- уведомления в интерфейсе и нативные уведомления браузера — после явного
  разрешения пользователя.

## Роли

| Роль | Назначение |
| --- | --- |
| **Оценщик-кассир** | Ведёт клиентов, ссуды и предметы залога в назначенных ломбардах; использует оперативные отчёты. |
| **Управляющий ломбардом** | Имеет права оценщика-кассира и дополнительно управляет сотрудниками и должностями своего ломбарда. |
| **Владелец** | Просматривает сведения и аналитику только по назначенному портфелю ломбардов. Данные не изменяет. |
| **Аналитик городского реестра** | Работает с городской аналитикой в режиме чтения, не изменяет оперативные данные. |
| **Регистратор городского реестра** | Ведёт ломбарды и владельцев, а также назначает рабочие области кассиров, управляющих и владельцев. |

Проверка прав не ограничивается скрытием кнопок в браузере. PostgreSQL-аккаунт
пользователя получает только допустимые `GRANT` и RLS-выборку; фронтенд
повторяет эти ограничения только для удобства работы.

## Технологии

- **База данных:** PostgreSQL 16+, SQL, PL/pgSQL, представления, функции,
  триггеры, индексы, RLS и лабораторное партиционирование;
- **Backend:** Java 21, Spring Boot, Spring Security, Spring Data JPA,
  PostgreSQL JDBC, JWT, Maven Wrapper;
- **Frontend:** React 18, TypeScript, Vite, Axios, Recharts, SheetJS;
- **Инфраструктура:** Docker Compose, GitHub Actions.

## Структура репозитория

```text
backend/                   Spring Boot REST API
frontend/                  React-клиент
database/                  схема, миграции, роли, отчёты и SQL-объекты
docs/                      описание ролей, интеграции и партиционирования
.github/workflows/ci.yml   проверка сборки в GitHub Actions
```

## Требования

- JDK 21 или более новая совместимая версия;
- Node.js 20+ и npm 10+;
- PostgreSQL 16+ либо Docker Desktop с Docker Compose;
- клиент `psql` для первоначального развёртывания базы данных.

Адреса при локальном запуске:

- фронтенд — `http://localhost:5173`;
- backend — `http://localhost:8080`;
- PostgreSQL из Compose — `localhost:5433`.

## Быстрый запуск

### 1. Подготовить переменные окружения

В корне репозитория создай локальный файл `.env`:

```bash
cp .env.example .env
```

Открой `.env` и замени все значения `change-me` на пароли созданных ролей
PostgreSQL. Этот файл содержит секреты и не должен попадать в Git.

### 2. Запустить PostgreSQL

```bash
set -a
source .env
set +a

docker compose --env-file .env -f database/docker-compose.yml up -d
```

Compose создаёт БД `pawnwhop`, пользователя `pawnwhop_user` и публикует её на
порту `5433`.

### 3. Создать объекты базы данных

Команды ниже предназначены для новой пустой базы. Их нужно выполнять из корня
репозитория после запуска контейнера:

```bash
set -a
source .env
set +a
export PGPASSWORD="$PAWNHOP_POSTGRES_SUPERUSER_PASSWORD"

for script in \
  schema.sql \
  employee_positions_migration.sql \
  jsonb_schema.sql \
  views.sql \
  modified_view.sql \
  functions.sql \
  triggers.sql \
  indexes.sql \
  partitioning.sql \
  partition_lab_refresh_migration.sql \
  data_architecture_migration.sql; do
  psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop \
    -v ON_ERROR_STOP=1 -f "database/$script"
done

psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop \
  -v ON_ERROR_STOP=1 \
  -v pawnwhop_assessor_cashier_password="$PAWNHOP_DB_ASSESSOR_CASHIER_PASSWORD" \
  -v pawnwhop_pawnshop_manager_password="$PAWNHOP_DB_PAWNSHOP_MANAGER_PASSWORD" \
  -v pawnwhop_owner_password="$PAWNHOP_DB_OWNER_PASSWORD" \
  -v pawnwhop_city_analyst_password="$PAWNHOP_DB_CITY_ANALYST_PASSWORD" \
  -v pawnwhop_registrar_password="$PAWNHOP_DB_REGISTRAR_PASSWORD" \
  -f database/roles.sql

for script in \
  role_scope_migration.sql \
  access_scope_ui_migration.sql \
  owner_pawnshop_scope_migration.sql \
  client_corrections_migration.sql; do
  psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop \
    -v ON_ERROR_STOP=1 -f "database/$script"
done
```

Для уже существующей базы предыдущей версии сначала выполни
`database/domain_roles_migration.sql`, затем повторно примени актуальные
`views.sql`, `functions.sql`, `roles.sql` и миграции рабочих областей из блока
выше. Скрипты созданы так, чтобы их можно было выполнять повторно.

После заполнения оперативной таблицы `loan` можно обновить лабораторные копии
для демонстрации партиционирования:

```bash
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop \
  -c "SELECT public.refresh_partition_lab_data();"
```

### 4. Запустить backend

```bash
cd backend

set -a
source ../.env
set +a

./mvnw spring-boot:run
```

IntelliJ IDEA не загружает `.env` в конфигурацию Spring Boot автоматически.
Для запуска кнопкой Run добавь переменные из корневого `.env` в поле
**Environment variables** конфигурации `BackendApplication` либо используй
плагин EnvFile.

### 5. Запустить frontend

В отдельном терминале:

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

Стандартная настройка `VITE_API_BASE_URL=/api` использует Vite proxy и
направляет запросы на `http://localhost:8080`.

## Первое назначение рабочих областей

Роли кассира, управляющего и владельца не получают случайный ломбард
автоматически. После создания данных войди под ролью **Регистратор городского
реестра**, открой страницу **«Рабочие области»** и назначь один или несколько
ломбардов нужной учётной записи. Это необходимо для корректной работы RLS и
списков выбора в формах.

Аналитик городского реестра и регистратор работают со всем городским реестром,
поэтому отдельное назначение им не требуется.

## Проверка сборки

```bash
cd backend
./mvnw -B -DskipTests package

cd ../frontend
npm run build
```

Workflow **Pawnhop CI** выполняет эти же проверки для каждого pull request в
`main` и после каждого push в `main`.

## Документация

- [Права ролей и распределение отчётов](docs/ROLE_ACCESS.md)
- [Соответствие REST API и экранов](docs/INTEGRATION_MAP.md)
- [Лабораторное партиционирование](docs/PARTITIONING.md)
- [Описание реализованных возможностей](docs/IMPLEMENTATION_REPORT.md)
- [История изменений](CHANGELOG.md)

## Важные замечания

- `.env`, `node_modules`, `target`, `.idea` и `.DS_Store` не должны быть
  закоммичены;
- техническое представление `vw_client_edit` не показывается пользователю:
  интерфейс называет операцию «Корректировка данных»;
- партиционированные таблицы — независимые лабораторные копии. Оперативной
  таблицей приложения остаётся `loan`.
