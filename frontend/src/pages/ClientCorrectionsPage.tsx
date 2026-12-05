import { useEffect, useState, type FormEvent } from "react";

import api from "@/api/client";
import { ClientWorkspaceTabs } from "@/components/ClientWorkspaceTabs";
import { useNotifications } from "@/context/NotificationContext";
import { formatDate } from "@/utils/formatters";

const PAGE_SIZE = 50;

type ClientCorrection = {
  clientId: number;
  lastName: string;
  firstName: string;
  middleName: string | null;
  birthDate: string | null;
  address: string | null;
  phone: string | null;
};

type CorrectionRequest = Omit<ClientCorrection, "clientId">;

type PageResponse<T> = {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
};

function errorMessage(error: unknown, fallback: string) {
  const candidate = error as { response?: { data?: { message?: string } } };
  return candidate.response?.data?.message || fallback;
}

export default function ClientCorrectionsPage() {
  const { notify } = useNotifications();
  const [items, setItems] = useState<ClientCorrection[]>([]);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Partial<CorrectionRequest>>({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load(requestedPage: number, requestedSearch = search) {
    setLoading(true);
    setError("");
    try {
      const response = await api.get<PageResponse<ClientCorrection>>("/clients/corrections", {
        params: { page: requestedPage, size: PAGE_SIZE, search: requestedSearch || undefined },
      });
      const result = response.data;
      setItems(result.content);
      setPage(result.number);
      setTotalElements(result.totalElements);
      setTotalPages(result.totalPages);
    } catch (loadError) {
      setItems([]);
      setTotalElements(0);
      setTotalPages(0);
      setError(errorMessage(loadError, "Не удалось загрузить клиентов для корректировки."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load(0, "");
    // Initial list only; subsequent requests are explicit search/pagination actions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startEditing(item: ClientCorrection) {
    setEditingId(item.clientId);
    setDraft({
      lastName: item.lastName,
      firstName: item.firstName,
      middleName: item.middleName || "",
      birthDate: item.birthDate || "",
      address: item.address || "",
      phone: item.phone || "",
    });
    setError("");
    setNotice("");
  }

  function cancelEditing() {
    setEditingId(null);
    setDraft({});
  }

  async function save(item: ClientCorrection) {
    if (!draft.lastName?.trim() || !draft.firstName?.trim()) {
      setError("Заполните фамилию и имя клиента.");
      return;
    }

    setSavingId(item.clientId);
    setError("");
    setNotice("");

    const payload: CorrectionRequest = {
      lastName: draft.lastName.trim(),
      firstName: draft.firstName.trim(),
      middleName: draft.middleName?.trim() || null,
      birthDate: draft.birthDate || null,
      address: draft.address?.trim() || null,
      phone: draft.phone?.trim() || null,
    };

    try {
      await api.put(`/clients/corrections/${item.clientId}`, payload);
      setItems((current) => current.map((row) => row.clientId === item.clientId ? { ...row, ...payload } : row));
      setEditingId(null);
      setDraft({});
      setNotice("Данные клиента обновлены.");
      notify("Данные клиента обновлены", "success");
    } catch (saveError) {
      setError(errorMessage(saveError, "Не удалось сохранить изменения клиента."));
    } finally {
      setSavingId(null);
    }
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const nextSearch = searchDraft.trim();
    setSearch(nextSearch);
    setEditingId(null);
    setDraft({});
    setNotice("");
    void load(0, nextSearch);
  }

  const formStyle = { width: "100%" };

  return <section className="client-corrections-page">
    <div className="page-header page-header-stripe">
      <div>
        <span className="eyebrow">Клиенты</span>
        <h1>Корректировка данных</h1>
        <p className="page-description">Уточняйте персональные и контактные данные клиентов, доступных вашей рабочей области.</p>
      </div>
    </div>

    <ClientWorkspaceTabs />

    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="form-success" role="status">{notice}</p>}

    <form className="corrections-search" onSubmit={submitSearch}>
      <label className="search-input"><span className="visually-hidden">Поиск клиентов</span><input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder="ФИО, телефон или адрес" /></label>
      <button type="submit" className="button button-secondary" disabled={loading}>Найти</button>
      {search && <button type="button" className="button button-secondary" onClick={() => { setSearchDraft(""); setSearch(""); void load(0, ""); }} disabled={loading}>Сбросить</button>}
    </form>

    <div className="corrections-summary">Найдено клиентов: <strong>{totalElements.toLocaleString("ru-RU")}</strong></div>

    <div className="table-card corrections-table-card">
      {loading ? <p className="table-message">Загрузка данных…</p> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Клиент</th><th>Дата рождения</th><th>Адрес</th><th>Телефон</th><th aria-label="Действия" /></tr></thead><tbody>
        {items.map((item) => {
          const editing = editingId === item.clientId;
          const saving = savingId === item.clientId;
          return <tr className={editing ? "correction-row-editing" : undefined} key={item.clientId}>
            <td>{editing ? <div className="correction-name-fields"><input style={formStyle} value={draft.lastName ?? ""} aria-label="Фамилия" onChange={(event) => setDraft((current) => ({ ...current, lastName: event.target.value }))} /><input style={formStyle} value={draft.firstName ?? ""} aria-label="Имя" onChange={(event) => setDraft((current) => ({ ...current, firstName: event.target.value }))} /><input style={formStyle} value={draft.middleName ?? ""} aria-label="Отчество" placeholder="Отчество" onChange={(event) => setDraft((current) => ({ ...current, middleName: event.target.value }))} /></div> : <strong>{[item.lastName, item.firstName, item.middleName].filter(Boolean).join(" ")}</strong>}</td>
            <td>{editing ? <input style={formStyle} type="date" value={draft.birthDate ?? ""} aria-label="Дата рождения" onChange={(event) => setDraft((current) => ({ ...current, birthDate: event.target.value }))} /> : formatDate(item.birthDate)}</td>
            <td>{editing ? <input style={formStyle} value={draft.address ?? ""} aria-label="Адрес" onChange={(event) => setDraft((current) => ({ ...current, address: event.target.value }))} /> : item.address || "—"}</td>
            <td>{editing ? <input style={formStyle} value={draft.phone ?? ""} aria-label="Телефон" onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value }))} /> : item.phone || "—"}</td>
            <td><div className="table-actions">{editing ? <><button type="button" className="button button-primary" disabled={saving} onClick={() => void save(item)}>{saving ? "Сохранение…" : "Сохранить"}</button><button type="button" className="button button-secondary" disabled={saving} onClick={cancelEditing}>Отмена</button></> : <button type="button" className="button button-secondary" disabled={editingId !== null} onClick={() => startEditing(item)}>Исправить</button>}</div></td>
          </tr>;
        })}
        {!items.length && <tr><td colSpan={5} className="table-message">По заданным условиям клиентов не найдено.</td></tr>}
      </tbody></table></div>}
    </div>

    {totalPages > 1 && <div className="pagination"><span>Страница {page + 1} из {totalPages}</span><div className="pagination-pages"><button className="pagination-arrow" disabled={loading || page === 0} onClick={() => void load(page - 1)}>‹</button><button className="pagination-arrow" disabled={loading || page >= totalPages - 1} onClick={() => void load(page + 1)}>›</button></div></div>}
  </section>;
}
