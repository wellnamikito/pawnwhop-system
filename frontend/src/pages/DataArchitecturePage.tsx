import { useEffect, useState } from "react";

import { dataArchitectureApi, type PartitionLabStatus } from "@/api/dataArchitecture";
import { useNotifications } from "@/context/NotificationContext";

function formatCount(value: number) {
  return value.toLocaleString("ru-RU");
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function errorMessage(error: unknown, fallback: string) {
  const candidate = error as { response?: { data?: { message?: string } } };
  return candidate.response?.data?.message || fallback;
}

export default function DataArchitecturePage() {
  const [status, setStatus] = useState<PartitionLabStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { notify } = useNotifications();

  async function load(showNotice = false) {
    setLoading(true);
    setError("");
    try {
      const result = await dataArchitectureApi.getPartitioningStatus();
      setStatus(result);
      if (showNotice) notify("Состояние структур данных обновлено", "info");
    } catch (loadError) {
      setStatus(null);
      setError(errorMessage(loadError, "Не удалось загрузить состояние структур данных."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return <section className="architecture-page">
    <div className="page-header page-header-stripe">
      <div>
        <span className="eyebrow">Городская аналитика</span>
        <h1>Архитектура данных</h1>
        <p className="page-description">Состояние копий данных для сравнения обычного, диапазонного и списочного хранения ссуд.</p>
      </div>
      <button className="button button-secondary" type="button" onClick={() => void load(true)} disabled={loading}>
        {loading ? "Обновление…" : "Обновить состояние"}
      </button>
    </div>

    {error && <div className="form-error" role="alert">{error}</div>}

    <article className="architecture-hero">
      <div>
        <span className="architecture-kicker">Контур хранения данных</span>
        <h2>Партиционирование ссуд</h2>
        <p>Основной реестр ссуд продолжает работать через единую таблицу. Копии ниже позволяют сравнить планы выполнения запросов для разных способов хранения.</p>
      </div>
      <div className="architecture-status">
        <span className={status ? "architecture-status-dot" : "architecture-status-dot architecture-status-dot--muted"} />
        <div><span>Последняя синхронизация</span><strong>{status ? formatDateTime(status.refreshedAt) : "Нет данных"}</strong></div>
      </div>
    </article>

    <div className="architecture-grid" aria-busy={loading}>
      <ArchitectureCard label="Основной реестр" value={status ? formatCount(status.sourceRows) : "—"} detail="Рабочие ссуды приложения" />
      <ArchitectureCard label="Диапазоны дат" value={status ? formatCount(status.rangeRows) : "—"} detail="RANGE-копия по датам" accent />
      <ArchitectureCard label="Группы ломбардов" value={status ? formatCount(status.listRows) : "—"} detail="LIST-копия за 2023 год" />
      <ArchitectureCard label="Контрольная копия" value={status ? formatCount(status.baselineRows) : "—"} detail="Обычная таблица за 2023 год" />
    </div>

    <article className="table-card architecture-methods">
      <div className="card-heading"><div><span className="eyebrow">Методы хранения</span><h2>Структура данных ссуд</h2></div></div>
      <div className="architecture-method-list">
        <Method code="RANGE" title="По дате выдачи" description="Ссуды распределяются по годам; 2023 год дополнительно разбит на кварталы. Это позволяет PostgreSQL отсечь ненужные секции при фильтре по дате." />
        <Method code="LIST" title="По группе ломбарда" description="Данные 2023 года группируются по диапазонам организаций. Подходит для сравнения выборок по группам ломбардов." />
        <Method code="BASELINE" title="Без секционирования" description="Контрольная таблица содержит те же данные 2023 года и нужна для сопоставления планов EXPLAIN без отсечения секций." />
      </div>
    </article>

    <p className="architecture-note">Доступ только для чтения. Обновление копий выполняет владелец базы данных в рамках обслуживания данных.</p>
  </section>;
}

function ArchitectureCard({ label, value, detail, accent = false }: { label: string; value: string; detail: string; accent?: boolean }) {
  return <article className={`architecture-card${accent ? " architecture-card--accent" : ""}`}>
    <span>{label}</span><strong>{value}</strong><small>{detail}</small>
  </article>;
}

function Method({ code, title, description }: { code: string; title: string; description: string }) {
  return <div className="architecture-method"><span>{code}</span><div><h3>{title}</h3><p>{description}</p></div></div>;
}
