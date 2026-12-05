import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { clientsApi } from "@/api/clients";
import { reportApi, type PawnshopLoanShareReportDto, type PawnshopStatisticsReportDto } from "@/api/endpoints";
import { loanApi } from "@/api/loans";
import { ownerApi } from "@/api/owner";
import { pawnshopApi, type PawnshopOption } from "@/api/pawnshop";
import { useAuth } from "@/context/AuthContext";
import type { Loan } from "@/types/loan";
import type { Role } from "@/types/auth";
import { formatDate } from "@/utils/formatters";

type DashboardData = {
  workspacePawnshops: PawnshopOption[];
  pawnshopCount?: number;
  ownerCount?: number;
  clientCount?: number;
  loanCount?: number;
  statistics: PawnshopStatisticsReportDto[];
  loanShares: PawnshopLoanShareReportDto[];
  sampleLoans: Loan[];
};

const ROLE_CONTENT: Record<Role, { eyebrow: string; title: string; description: string; source: string }> = {
  ASSESSOR_CASHIER: {
    eyebrow: "Рабочее место",
    title: "Операции по ссудам",
    description: "Оформляйте клиентов, ссуды и залоги только в закреплённом ломбарде.",
    source: "Операционный реестр",
  },
  PAWNSHOP_MANAGER: {
    eyebrow: "Рабочее место",
    title: "Контур управления",
    description: "Контролируйте операции и сотрудников закреплённых ломбардов.",
    source: "Операционный контур",
  },
  OWNER: {
    eyebrow: "Портфель владельца",
    title: "Состояние портфеля",
    description: "Сводные показатели по принадлежащим вам ломбардам без доступа к клиентским карточкам.",
    source: "Отчёты портфеля",
  },
  CITY_ANALYST: {
    eyebrow: "Городской реестр",
    title: "Сводная аналитика",
    description: "Сравнивайте работу ломбардов города без изменения первичных данных.",
    source: "Городские отчёты",
  },
  REGISTRAR: {
    eyebrow: "Городской реестр",
    title: "Ведение реестра",
    description: "Поддерживайте сведения о ломбардах и владельцах в актуальном состоянии.",
    source: "Реестры организаций",
  },
};

function amount(value?: number) {
  return value === undefined ? "—" : `${value.toLocaleString("ru-RU", { maximumFractionDigits: 2 })} ₽`;
}

function count(value?: number) {
  return value === undefined ? "—" : value.toLocaleString("ru-RU");
}

function loanStatus(loan: Loan) {
  if (loan.isReturned) return <span className="status status-returned">Возвращена</span>;
  if (loan.returnDate && loan.returnDate < new Date().toISOString().slice(0, 10)) return <span className="status status-overdue">Просрочена</span>;
  return <span className="status status-open">Открыта</span>;
}

function fulfilled<T>(result: PromiseSettledResult<T>) {
  return result.status === "fulfilled" ? result.value : undefined;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const role = user?.role;
  const content = role ? ROLE_CONTENT[role] : null;
  const isOperational = role === "ASSESSOR_CASHIER" || role === "PAWNSHOP_MANAGER";
  const canSeeFinancials = role === "PAWNSHOP_MANAGER" || role === "OWNER" || role === "CITY_ANALYST";

  useEffect(() => {
    if (!role) return;

    let disposed = false;

    async function loadDashboard() {
      setLoading(true);
      setError(null);

      try {
        const base: DashboardData = {
          workspacePawnshops: [],
          statistics: [],
          loanShares: [],
          sampleLoans: [],
        };

        if (role === "ASSESSOR_CASHIER" || role === "PAWNSHOP_MANAGER") {
          const [scopeResult, clientsResult, loansResult, statisticsResult] = await Promise.allSettled([
            pawnshopApi.getOptions(),
            clientsApi.getPage(0, 1),
            loanApi.getPage(0, 5),
            role === "PAWNSHOP_MANAGER" ? reportApi.pawnshopLoanStatistics() : Promise.resolve([] as PawnshopStatisticsReportDto[]),
          ]);
          const scope = fulfilled(scopeResult);
          const clients = fulfilled(clientsResult);
          const loans = fulfilled(loansResult);
          base.workspacePawnshops = scope ?? [];
          base.clientCount = clients?.totalElements;
          base.loanCount = loans?.totalElements;
          base.sampleLoans = loans?.content ?? [];
          base.statistics = fulfilled(statisticsResult) ?? [];
          if (!scope && !clients && !loans) throw new Error("operational dashboard unavailable");
        }

        if (role === "OWNER" || role === "CITY_ANALYST") {
          const [pawnshopsResult, statisticsResult, sharesResult] = await Promise.allSettled([
            pawnshopApi.getPage(0, 1),
            reportApi.pawnshopLoanStatistics(),
            role === "CITY_ANALYST" ? reportApi.pawnshopLoanShare() : Promise.resolve([] as PawnshopLoanShareReportDto[]),
          ]);
          const pawnshops = fulfilled(pawnshopsResult);
          const statistics = fulfilled(statisticsResult);
          base.pawnshopCount = pawnshops?.totalElements;
          base.statistics = statistics ?? [];
          base.loanShares = fulfilled(sharesResult) ?? [];
          if (!pawnshops && !statistics) throw new Error("portfolio dashboard unavailable");
        }

        if (role === "REGISTRAR") {
          const [pawnshopsResult, ownersResult] = await Promise.allSettled([
            pawnshopApi.getPage(0, 1),
            ownerApi.getAll(0, 1),
          ]);
          const pawnshops = fulfilled(pawnshopsResult);
          const owners = fulfilled(ownersResult);
          base.pawnshopCount = pawnshops?.totalElements;
          base.ownerCount = owners?.totalElements;
          if (!pawnshops && !owners) throw new Error("registry dashboard unavailable");
        }

        if (!disposed) setData(base);
      } catch {
        if (!disposed) setError("Не удалось загрузить данные рабочего места. Проверьте подключение к серверу и назначение области доступа роли.");
      } finally {
        if (!disposed) setLoading(false);
      }
    }

    void loadDashboard();
    return () => { disposed = true; };
  }, [role]);

  const financials = useMemo(() => ({
    totalAmount: data?.statistics.reduce((sum, row) => sum + Number(row.totalAmount || 0), 0),
    openLoans: data?.statistics.reduce((sum, row) => sum + Number(row.notReturnedCount || 0), 0),
  }), [data?.statistics]);

  if (!role || !content) return null;

  return (
    <section className="dashboard role-dashboard">
      <div className={`dashboard-hero dashboard-hero--${role.toLowerCase()}`}>
        <div>
          <span className="eyebrow eyebrow-light">{content.eyebrow}</span>
          <h1>{content.title}</h1>
          <p>{content.description}</p>
        </div>
        <div className="dashboard-hero-meta"><span>Источник данных</span><strong>{content.source}</strong></div>
      </div>

      {error && <div className="form-error" role="alert">{error}</div>}

      {role === "ASSESSOR_CASHIER" && <>
        <div className="metric-grid metric-grid--operational" aria-busy={loading}>
          <Metric label="Рабочий ломбард" value={loading ? "…" : workspaceName(data?.workspacePawnshops)} detail="Назначен в базе данных" />
          <Metric label="Ссуды" value={loading ? "…" : count(data?.loanCount)} detail="В рабочем реестре" to="/loans" />
          <Metric label="Клиенты" value={loading ? "…" : count(data?.clientCount)} detail="Связанные с ломбардом" to="/clients" />
          <Metric label="Рабочие запросы" value="→" detail="Контроль сроков и залогов" to="/reports" />
        </div>
        <OperationalPanel loading={loading} loans={data?.sampleLoans ?? []} />
      </>}

      {role === "PAWNSHOP_MANAGER" && <>
        <div className="metric-grid" aria-busy={loading}>
          <Metric label="Ломбарды в управлении" value={loading ? "…" : count(data?.workspacePawnshops.length)} detail="Назначенные организации" />
          <Metric label="Ссуды" value={loading ? "…" : count(data?.loanCount)} detail="В рабочем контуре" to="/loans" />
          <Metric label="Клиенты" value={loading ? "…" : count(data?.clientCount)} detail="Связанные с операциями" to="/clients" />
          <Metric label="Невозвращённые" value={loading ? "…" : count(financials.openLoans)} detail="По итоговому отчёту" to="/reports" />
        </div>
        <FinancialPanel loading={loading} total={financials.totalAmount} statistics={data?.statistics ?? []} title="Операционная сводка" />
      </>}

      {role === "OWNER" && <>
        <div className="metric-grid" aria-busy={loading}>
          <Metric label="Ломбарды портфеля" value={loading ? "…" : count(data?.pawnshopCount)} detail="Закреплённые организации" to="/pawnshops" />
          <Metric label="Выданные ссуды" value={loading ? "…" : count(data?.statistics.reduce((sum, row) => sum + Number(row.totalLoans || 0), 0))} detail="По отчётам портфеля" to="/reports" />
          <Metric label="Объём ссуд" value={loading ? "…" : amount(financials.totalAmount)} detail="По итоговому отчёту" to="/reports" />
          <Metric label="Невозвращённые" value={loading ? "…" : count(financials.openLoans)} detail="Требуют контроля" to="/reports" />
        </div>
        <FinancialPanel loading={loading} total={financials.totalAmount} statistics={data?.statistics ?? []} title="Структура портфеля" />
      </>}

      {role === "CITY_ANALYST" && <>
        <div className="metric-grid" aria-busy={loading}>
          <Metric label="Ломбарды города" value={loading ? "…" : count(data?.pawnshopCount)} detail="Записи городского реестра" to="/reports" />
          <Metric label="Выданные ссуды" value={loading ? "…" : count(data?.statistics.reduce((sum, row) => sum + Number(row.totalLoans || 0), 0))} detail="Во всех организациях" to="/reports" />
          <Metric label="Объём ссуд" value={loading ? "…" : amount(financials.totalAmount)} detail="Суммарно по городу" to="/reports" />
          <Metric label="Невозвращённые" value={loading ? "…" : count(financials.openLoans)} detail="По городскому реестру" to="/reports" />
          <Metric label="Архитектура БД" value="→" detail="Статус структур данных" to="/data-architecture" />
        </div>
        <SharePanel loading={loading} shares={data?.loanShares ?? []} />
      </>}

      {role === "REGISTRAR" && <>
        <div className="metric-grid metric-grid--registry" aria-busy={loading}>
          <Metric label="Ломбарды" value={loading ? "…" : count(data?.pawnshopCount)} detail="Организации в реестре" to="/pawnshops" />
          <Metric label="Владельцы" value={loading ? "…" : count(data?.ownerCount)} detail="Связанные записи" to="/owners" />
        </div>
        <article className="card dashboard-card role-action-card">
          <div><span className="eyebrow">Рабочие действия</span><h2>Ведение городского реестра</h2><p className="muted">Создавайте и уточняйте сведения о ломбардах и владельцах. Финансовые операции и клиентские данные для этой роли недоступны.</p></div>
          <div className="dashboard-actions"><Link className="button button-primary" to="/pawnshops">Открыть ломбарды</Link><Link className="button button-secondary" to="/owners">Открыть владельцев</Link></div>
        </article>
      </>}

      {isOperational && <article className="dashboard-source-note"><span className="source-dot" /><div><strong>Ограниченная область работы.</strong> Ломбард подставляется из серверного назначения роли; выбрать произвольную организацию нельзя.</div></article>}
      {!isOperational && canSeeFinancials && <article className="dashboard-source-note"><span className="source-dot" /><div><strong>Только подтверждённые данные.</strong> Показатели строятся из серверных отчётов; фиктивная динамика и события не отображаются.</div></article>}
    </section>
  );
}

function workspaceName(pawnshops?: PawnshopOption[]) {
  if (!pawnshops?.length) return "Не назначен";
  if (pawnshops.length === 1) return pawnshops[0].name;
  return `${pawnshops.length} организации`;
}

function Metric({ label, value, detail, to }: { label: string; value: string; detail: string; to?: string }) {
  const content = <><span className="metric-label">{label}</span><strong>{value}</strong><span className="metric-detail">{detail}</span></>;
  return to ? <Link to={to} className="metric-card">{content}</Link> : <article className="metric-card">{content}</article>;
}

function OperationalPanel({ loading, loans }: { loading: boolean; loans: Loan[] }) {
  return <article className="card dashboard-card registry-card">
    <div className="card-heading"><div><span className="eyebrow">Последние операции</span><h2>Ссуды в работе</h2></div><Link to="/loans" className="text-link">Открыть реестр</Link></div>
    {loading ? <div className="table-message">Загрузка данных…</div> : loans.length ? <div className="compact-list">{loans.map((loan) => <div className="compact-row" key={loan.loanId}><div><b>{loan.client}</b><span>{formatDate(loan.issueDate)} · {loan.returnDate ? formatDate(loan.returnDate) : "срок не указан"}</span></div><div><strong>{amount(loan.amount)}</strong>{loanStatus(loan)}</div></div>)}</div> : <div className="table-message">В доступной области нет ссуд.</div>}
  </article>;
}

function FinancialPanel({ loading, total, statistics, title }: { loading: boolean; total?: number; statistics: PawnshopStatisticsReportDto[]; title: string }) {
  return <article className="card dashboard-card financial-card">
    <div className="card-heading"><div><span className="eyebrow">Итоговый отчёт</span><h2>{title}</h2></div><Link to="/reports" className="text-link">Открыть отчёты</Link></div>
    <strong className="financial-total">{loading ? "…" : amount(total)}</strong>
    <p className="muted">Сумма формируется из разрешённой серверной выборки.</p>
    {!loading && statistics.length > 0 && <div className="share-list">{statistics.slice(0, 5).map((row) => <div className="share-row" key={row.pawnshopId}><span>{row.name}</span><b>{amount(Number(row.totalAmount || 0))}</b></div>)}</div>}
  </article>;
}

function SharePanel({ loading, shares }: { loading: boolean; shares: PawnshopLoanShareReportDto[] }) {
  const visibleShares = shares.slice().sort((left, right) => Number(right.percentOfTotal) - Number(left.percentOfTotal)).slice(0, 5);
  return <article className="card dashboard-card financial-card">
    <div className="card-heading"><div><span className="eyebrow">Структура города</span><h2>Доля организаций в объёме ссуд</h2></div><Link to="/reports" className="text-link">Все отчёты</Link></div>
    {loading ? <div className="table-message">Загрузка данных…</div> : visibleShares.length ? <div className="share-list">{visibleShares.map((item) => <div className="share-row" key={item.pawnshopId}><span>{item.name}</span><div className="share-track"><i style={{ width: `${Math.min(Math.max(Number(item.percentOfTotal || 0), 0), 100)}%` }} /></div><b>{Number(item.percentOfTotal || 0).toLocaleString("ru-RU", { maximumFractionDigits: 1 })}%</b></div>)}</div> : <div className="table-message">Нет данных для распределения.</div>}
  </article>;
}
