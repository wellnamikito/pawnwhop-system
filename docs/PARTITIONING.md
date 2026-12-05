# Партиционирование: техническая часть лабораторной работы

Партиционирование не является рабочей функцией ломбарда и поэтому не
отображается в меню Pawnhop. Основная таблица `public.loan` остаётся
единственным источником данных для API, реестров, отчётов и ролей.

## Учебные копии

`database/partitioning.sql` создаёт независимые от приложения таблицы:

| Таблица | Назначение |
| --- | --- |
| `loan_range` | RANGE-партиционирование по `issue_date`; 2023 год дополнительно разбит на кварталы. |
| `loan_list` | LIST-партиционирование данных 2023 года по группе идентификатора ломбарда. |
| `loan_plain` | Непартиционированная контрольная копия тех же данных 2023 года. |

Скрипт содержит `EXPLAIN (ANALYZE, BUFFERS)`-запросы для сравнения планов и
partition pruning. Они выполняются в PostgreSQL-клиенте или IDE, а не в
Frontend.

## Первичная настройка

После загрузки основной схемы и тестовых данных выполните один раз:

```bash
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/partitioning.sql
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/partition_lab_refresh_migration.sql
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/data_architecture_migration.sql
```

Второй скрипт создаёт `public.refresh_partition_lab_data()` и сразу
заполняет учебные копии из `public.loan`. Третий добавляет безопасную функцию
сводного статуса для страницы **«Архитектура данных»** аналитика городского
реестра.

## Обновление перед демонстрацией

После изменения тестовых ссуд достаточно выполнить:

```sql
SELECT public.refresh_partition_lab_data();
```

Команда очищает и заново наполняет только `loan_range`, `loan_list` и
`loan_plain`. Рабочие данные в `public.loan` не изменяются.

Для старой локальной базы, где ранее запускался
`partition_scope_migration.sql`, сначала один раз примените:

```bash
psql -h localhost -p 5433 -U pawnwhop_user -d pawnwhop -f database/partition_lab_cleanup_migration.sql
```

Ни одна из пяти прикладных ролей не получает прав на эти учебные таблицы.
Аналитик городского реестра получает только право выполнить
`get_partition_lab_status()` и увидеть агрегированные количества строк и дату
последнего обновления в интерфейсе; строкам ссуд и операции обновления для
этой роли недоступны.
