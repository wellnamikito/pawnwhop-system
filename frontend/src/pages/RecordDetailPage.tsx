import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { clientsApi } from "@/api/clients";
import { loanApi, loanItemApi } from "@/api/loans";
import { pawnshopApi } from "@/api/pawnshop";
import type { Client } from "@/types/client";
import type { Loan, LoanItem } from "@/types/loan";
import type { Pawnshop } from "@/types/pawnshop";
import { formatDate } from "@/utils/formatters";

type Kind = "client" | "pawnshop" | "loan";
type RecordData = Client | Pawnshop | Loan;

const pageMeta: Record<Kind, { title: string; registry: string; registryLabel: string }> = {
  client: { title: "Карточка клиента", registry: "/clients", registryLabel: "К реестру клиентов" },
  pawnshop: { title: "Карточка ломбарда", registry: "/pawnshops", registryLabel: "К реестру ломбардов" },
  loan: { title: "Карточка ссуды", registry: "/loans", registryLabel: "К реестру ссуд" },
};

function isKind(value: string | undefined): value is Kind {
  return value === "client" || value === "pawnshop" || value === "loan";
}

function fullName(client: Client) {
  return [client.lastName, client.firstName, client.middleName].filter(Boolean).join(" ");
}

function loanStatus(loan: Loan) {
  if (loan.isReturned) return <span className="status status-returned">Возвращена</span>;
  if (loan.returnDate && loan.returnDate < new Date().toISOString().slice(0, 10)) return <span className="status status-overdue">Просрочена</span>;
  return <span className="status status-open">Открыта</span>;
}

function DetailGrid({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return <dl className="detail-grid">{rows.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}</dl>;
}

export default function RecordDetailPage() {
  const { kind: rawKind, id: rawId } = useParams();
  const kind = isKind(rawKind) ? rawKind : undefined;
  const id = Number(rawId);
  const [record, setRecord] = useState<RecordData | null>(null);
  const [loanItems, setLoanItems] = useState<LoanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!kind || !Number.isInteger(id) || id < 1) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setNotFound(false);
    const request = kind === "client" ? clientsApi.getById(id) : kind === "pawnshop" ? pawnshopApi.getById(id) : loanApi.getById(id);
    void request.then(async (value) => {
      const items = kind === "loan" ? await loanItemApi.list(id) : [];
      if (!cancelled) {
        setRecord(value);
        setLoanItems(items);
      }
    }).catch((requestError: { response?: { status?: number } }) => {
      if (cancelled) return;
      if (requestError.response?.status === 404) setNotFound(true);
      else setError("Не удалось загрузить карточку. Проверьте подключение к серверу и права доступа.");
    }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [kind, id]);

  if (!kind) return <section className="not-found"><h1>Страница не найдена</h1><Link className="button button-primary" to="/">На главную</Link></section>;
  const meta = pageMeta[kind];
  if (loading) return <section><Link className="back-link" to={meta.registry}>← {meta.registryLabel}</Link><div className="detail-skeleton" aria-label="Загрузка карточки" /></section>;
  if (notFound) return <section className="not-found"><span className="eyebrow">404</span><h1>Запись не найдена</h1><p>Она могла быть удалена или недоступна вашей роли.</p><Link className="button button-primary" to={meta.registry}>{meta.registryLabel}</Link></section>;
  if (error || !record) return <section className="not-found"><h1>Не удалось открыть карточку</h1><p>{error}</p><Link className="button button-primary" to={meta.registry}>{meta.registryLabel}</Link></section>;

  const title = kind === "client" ? fullName(record as Client) : kind === "pawnshop" ? (record as Pawnshop).name : "Карточка ссуды";
  const clientRows = kind === "client" ? [
    { label: "Дата рождения", value: formatDate((record as Client).birthDate) },
    { label: "Социальный статус", value: (record as Client).socialStatus },
    { label: "Телефон", value: (record as Client).phone },
    { label: "Адрес", value: (record as Client).address },
  ] : [];
  const pawnshopRows = kind === "pawnshop" ? [
    { label: "Форма собственности", value: (record as Pawnshop).ownershipType },
    { label: "Владелец", value: (record as Pawnshop).owner },
    { label: "Район", value: (record as Pawnshop).district },
    { label: "Адрес", value: (record as Pawnshop).address },
    { label: "Телефон", value: (record as Pawnshop).phone },
    { label: "Режим работы", value: `${String((record as Pawnshop).openingHour ?? "—").padStart(2, "0")}:00 — ${String((record as Pawnshop).closingHour ?? "—").padStart(2, "0")}:00` },
  ] : [];
  const loanRows = kind === "loan" ? [
    { label: "Ломбард", value: (record as Loan).pawnshop },
    { label: "Клиент", value: (record as Loan).client },
    { label: "Сумма", value: `${Number((record as Loan).amount).toLocaleString("ru-RU")} ₽` },
    { label: "Дата выдачи", value: formatDate((record as Loan).issueDate) },
    { label: "Плановая дата возврата", value: formatDate((record as Loan).returnDate) },
    { label: "Штраф", value: (record as Loan).penaltyPercent == null ? "—" : `${(record as Loan).penaltyPercent}%` },
    { label: "Статус", value: loanStatus(record as Loan) },
  ] : [];

  return <section className="record-detail">
    <Link className="back-link" to={meta.registry}>← {meta.registryLabel}</Link>
    <header className="detail-header"><div><span className="eyebrow">{meta.title}</span><h1>{title}</h1><p>Актуальные сведения из защищённого сервера Pawnhop.</p></div>{kind === "loan" && loanStatus(record as Loan)}</header>
    <article className="card detail-card"><h2>Основная информация</h2><DetailGrid rows={kind === "client" ? clientRows : kind === "pawnshop" ? pawnshopRows : loanRows} /></article>
    {kind === "loan" && <article className="card detail-card"><h2>Залоговые предметы</h2>{loanItems.length ? <div className="detail-items">{loanItems.map((item) => <div key={`${item.loanId}-${item.itemTypeId}`}><b>{item.itemTypeName}</b><span>{item.itemDescription}</span><strong>{Number(item.itemValue).toLocaleString("ru-RU")} ₽</strong></div>)}</div> : <p className="muted">По этой ссуде нет предметов залога.</p>}</article>}
    <p className="detail-note">История изменений не показана: существующий Backend не предоставляет журнал аудита. Данные не заменяются фиктивной историей.</p>
  </section>;
}
