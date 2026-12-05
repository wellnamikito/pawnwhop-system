import { useEffect, useState } from "react";

import api from "@/api/client";
import { pawnshopApi, type PawnshopOption } from "@/api/pawnshop";
import { useNotifications } from "@/context/NotificationContext";

type ScopeAccount = "pawnwhop_assessor_cashier" | "pawnwhop_pawnshop_manager" | "pawnwhop_owner";

type PawnshopScope = {
  databaseUsername: ScopeAccount;
  accountLabel: string;
  pawnshopId: number;
  pawnshopName: string;
};

const accounts: Array<{ username: ScopeAccount; label: string; description: string }> = [
  {
    username: "pawnwhop_assessor_cashier",
    label: "Оценщик-кассир",
    description: "Оформляет клиентов, ссуды и залоги в назначенных ломбардах.",
  },
  {
    username: "pawnwhop_pawnshop_manager",
    label: "Управляющий ломбардом",
    description: "Контролирует операции и сотрудников назначенных ломбардов.",
  },
  {
    username: "pawnwhop_owner",
    label: "Владелец",
    description: "Просматривает аналитику только по ломбардам, назначенным в его портфель.",
  },
];

function errorMessage(error: unknown, fallback: string) {
  const candidate = error as { response?: { data?: { message?: string } } };
  return candidate.response?.data?.message || fallback;
}

export default function AccessScopesPage() {
  const { notify } = useNotifications();
  const [scopes, setScopes] = useState<PawnshopScope[]>([]);
  const [pawnshops, setPawnshops] = useState<PawnshopOption[]>([]);
  const [username, setUsername] = useState<ScopeAccount>(accounts[0].username);
  const [pawnshopId, setPawnshopId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [scopeRows, pawnshopRows] = await Promise.all([
        api.get<PawnshopScope[]>("/access-scopes/pawnshops"),
        pawnshopApi.getOptions(),
      ]);
      setScopes(scopeRows.data);
      setPawnshops(pawnshopRows);
      setPawnshopId((current) => current || (pawnshopRows[0] ? String(pawnshopRows[0].id) : ""));
    } catch (loadError) {
      setError(errorMessage(loadError, "Не удалось загрузить назначения рабочих областей."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function assign() {
    if (!pawnshopId) {
      setError("Выберите ломбард для назначения.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await api.post("/access-scopes/pawnshops", {
        databaseUsername: username,
        pawnshopId: Number(pawnshopId),
      });
      await load();
      notify("Рабочая область назначена", "success");
    } catch (saveError) {
      setError(errorMessage(saveError, "Не удалось сохранить назначение."));
    } finally {
      setSaving(false);
    }
  }

  async function revoke(scope: PawnshopScope) {
    if (!window.confirm(`Убрать «${scope.pawnshopName}» из рабочей области роли «${scope.accountLabel}»?`)) return;

    setError(null);
    try {
      await api.delete(`/access-scopes/pawnshops/${scope.pawnshopId}`, {
        params: { databaseUsername: scope.databaseUsername },
      });
      await load();
      notify("Рабочая область удалена", "info");
    } catch (removeError) {
      setError(errorMessage(removeError, "Не удалось удалить назначение."));
    }
  }

  const selectedAccount = accounts.find((account) => account.username === username)!;

  return <section className="access-scopes-page">
    <div className="page-header page-header-stripe">
      <div>
        <span className="eyebrow">Городской реестр</span>
        <h1>Рабочие области</h1>
        <p className="page-description">Регистратор назначает организации для работы и анализа. Список определяет доступные ломбарды в формах, реестрах и отчётах каждой роли.</p>
      </div>
    </div>

    {error && <div className="form-error" role="alert">{error}</div>}

    <article className="card scope-assignment-card">
      <div className="scope-assignment-heading">
        <div><span className="eyebrow">Новое назначение</span><h2>Закрепить рабочий ломбард</h2></div>
        <p>{selectedAccount.description}</p>
      </div>
      <div className="form-grid scope-assignment-form">
        <label>Учётная роль
          <select value={username} onChange={(event) => setUsername(event.target.value as ScopeAccount)} disabled={saving}>
            {accounts.map((account) => <option key={account.username} value={account.username}>{account.label}</option>)}
          </select>
        </label>
        <label>Ломбард
          <select value={pawnshopId} onChange={(event) => setPawnshopId(event.target.value)} disabled={saving || loading || !pawnshops.length}>
            {!pawnshops.length && <option value="">Нет доступных ломбардов</option>}
            {pawnshops.map((pawnshop) => <option key={pawnshop.id} value={pawnshop.id}>{pawnshop.name}</option>)}
          </select>
        </label>
        <button type="button" className="button button-primary" onClick={() => void assign()} disabled={saving || loading || !pawnshops.length}>
          {saving ? "Сохранение…" : "Назначить"}
        </button>
      </div>
    </article>

    <article className="table-card scope-table-card">
      <div className="card-heading"><div><span className="eyebrow">Текущие назначения</span><h2>Роли и закреплённые ломбарды</h2></div><button className="button button-secondary" onClick={() => void load()} disabled={loading}>Обновить</button></div>
      {loading ? <p className="table-message">Загрузка назначений…</p> : <div className="table-scroll"><table className="data-table"><thead><tr><th>Роль</th><th>Ломбард</th><th aria-label="Действия" /></tr></thead><tbody>
        {scopes.map((scope) => <tr key={`${scope.databaseUsername}-${scope.pawnshopId}`}><td>{scope.accountLabel}</td><td>{scope.pawnshopName}</td><td><button className="button button-danger" onClick={() => void revoke(scope)}>Убрать</button></td></tr>)}
        {!scopes.length && <tr><td colSpan={3} className="table-message">Назначений пока нет. Закрепите хотя бы один ломбард за нужной ролью.</td></tr>}
      </tbody></table></div>}
    </article>
  </section>;
}
