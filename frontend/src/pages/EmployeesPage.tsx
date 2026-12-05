import { useEffect, useRef, useState } from "react";

import { employeeApi } from "@/api/employees";
import { positionApi } from "@/api/dictionary";
import { pawnshopApi } from "@/api/pawnshop";
import { DataTable, type Column } from "@/components/DataTable/DataTable";
import { Modal } from "@/components/Modal/Modal";
import { ResourceCrudPage, type ResourceConfig } from "@/components/ResourceCrudPage";
import type { Dictionary } from "@/types/dictionary";
import type { Employee, EmployeeRequest } from "@/types/employee";
import { formatDate } from "@/utils/formatters";
import { useNotifications } from "@/context/NotificationContext";

const PAGE_SIZE = 25;

type EmployeeRow = Employee & {
  fullName: string;
  pawnshopName: string;
  positionName: string;
};

function errorMessage(error: unknown, fallback: string) {
  const candidate = error as { response?: { data?: { message?: string } } };
  return candidate.response?.data?.message || fallback;
}

export default function EmployeesPage() {
  const { notify } = useNotifications();
  const [activeTab, setActiveTab] = useState<"employees" | "positions">("employees");
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [pawnshops, setPawnshops] = useState<Dictionary[]>([]);
  const [positions, setPositions] = useState<Dictionary[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [draft, setDraft] = useState<Partial<EmployeeRequest> | null>(null);
  const [saving, setSaving] = useState(false);
  const firstSearch = useRef(true);

  async function loadCatalogs() {
    // A manager may work only with pawnshops assigned in PostgreSQL RLS.
    // The full registry endpoint joins registry-only fields and is deliberately
    // unavailable here; the lightweight options endpoint returns exactly the
    // manager's permitted organizations.
    const [pawnshopRows, positionRows] = await Promise.all([
      pawnshopApi.getOptions(),
      positionApi.getAll(),
    ]);
    setPawnshops(pawnshopRows);
    setPositions(positionRows);
    return { pawnshops: pawnshopRows, positions: positionRows };
  }

  async function loadEmployees(requestedPage = page, requestedSearch = search) {
    setLoading(true);
    setError(null);
    try {
      const [result, catalogs] = await Promise.all([
        employeeApi.getPage(requestedPage, PAGE_SIZE, requestedSearch),
        loadCatalogs(),
      ]);
      const pawnshopNames = new Map(catalogs.pawnshops.map((row) => [row.id, row.name]));
      const positionNames = new Map(catalogs.positions.map((row) => [row.id, row.name]));

      setEmployees(result.content.map((row) => ({
        ...row,
        fullName: [row.lastName, row.firstName, row.middleName].filter(Boolean).join(" "),
        pawnshopName: pawnshopNames.get(row.pawnshopId) || "Ломбард не указан",
        positionName: positionNames.get(row.positionId) || "Должность не указана",
      })));
      setPage(result.number);
      setTotalPages(result.totalPages);
      setTotalElements(result.totalElements);
    } catch (loadError) {
      setEmployees([]);
      setTotalPages(0);
      setTotalElements(0);
      setError(errorMessage(loadError, "Не удалось загрузить реестр сотрудников."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadEmployees(0, "");
  }, []);

  useEffect(() => {
    if (firstSearch.current) {
      firstSearch.current = false;
      return;
    }
    const timeout = window.setTimeout(() => void loadEmployees(0, search), 350);
    return () => window.clearTimeout(timeout);
  }, [search]);

  function openCreate() {
    setEditing(null);
    setDraft({
      pawnshopId: pawnshops[0]?.id,
      positionId: positions[0]?.id,
      lastName: "",
      firstName: "",
      middleName: "",
      address: "",
      phone: "",
      hireDate: new Date().toISOString().slice(0, 10),
    });
    setError(null);
  }

  function openEdit(row: EmployeeRow) {
    setEditing(row);
    setDraft({
      pawnshopId: row.pawnshopId,
      positionId: row.positionId,
      lastName: row.lastName,
      firstName: row.firstName,
      middleName: row.middleName || "",
      address: row.address,
      phone: row.phone || "",
      hireDate: row.hireDate,
    });
    setError(null);
  }

  function updateDraft<K extends keyof EmployeeRequest>(key: K, value: EmployeeRequest[K]) {
    setDraft((current) => current ? { ...current, [key]: value } : current);
  }

  async function saveEmployee() {
    if (!draft) return;
    const requiredFields: (keyof EmployeeRequest)[] = [
      "pawnshopId", "positionId", "lastName", "firstName", "address", "hireDate",
    ];
    if (requiredFields.some((key) => !draft[key])) {
      setError("Заполните обязательные поля сотрудника.");
      return;
    }

    const payload: EmployeeRequest = {
      pawnshopId: Number(draft.pawnshopId),
      positionId: Number(draft.positionId),
      lastName: String(draft.lastName).trim(),
      firstName: String(draft.firstName).trim(),
      middleName: String(draft.middleName || "").trim() || null,
      address: String(draft.address).trim(),
      phone: String(draft.phone || "").trim() || null,
      hireDate: String(draft.hireDate),
    };

    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await employeeApi.update(editing.employeeId, payload);
      } else {
        await employeeApi.create(payload);
      }
      setDraft(null);
      setEditing(null);
      await loadEmployees(page, search);
      notify(editing ? "Данные сотрудника обновлены" : "Сотрудник добавлен в реестр", "success");
    } catch (saveError) {
      setError(errorMessage(saveError, "Не удалось сохранить сотрудника."));
    } finally {
      setSaving(false);
    }
  }

  async function deleteEmployee(row: EmployeeRow) {
    if (!window.confirm(`Удалить сотрудника «${row.fullName}»?`)) return;
    try {
      await employeeApi.remove(row.employeeId);
      const targetPage = page > 0 && employees.length === 1 ? page - 1 : page;
      await loadEmployees(targetPage, search);
      notify("Сотрудник удалён", "info");
    } catch (deleteError) {
      setError(errorMessage(deleteError, "Не удалось удалить сотрудника."));
    }
  }

  const employeeColumns: Column<EmployeeRow>[] = [
    { key: "fullName", header: "Сотрудник", accessor: (row) => row.fullName },
    { key: "pawnshopName", header: "Ломбард", accessor: (row) => row.pawnshopName },
    { key: "positionName", header: "Должность", accessor: (row) => row.positionName },
    { key: "phone", header: "Телефон", accessor: (row) => row.phone || "" },
    { key: "hireDate", header: "Принят", accessor: (row) => formatDate(row.hireDate) },
  ];

  const positionConfig: ResourceConfig<Dictionary> = {
    title: "Должность",
    modalDescription: "Укажите короткое наименование, которое будет доступно при оформлении сотрудника.",
    modalClassName: "position-modal",
    permissionResource: "employees",
    idField: "id",
    emptyDraft: { name: "" },
    searchPlaceholder: "Поиск должности",
    columns: [
      { key: "name", header: "Наименование", accessor: (row) => row.name },
    ],
    fields: [{ key: "name", label: "Наименование", type: "text" }],
    service: {
      list: () => positionApi.getAll(),
      create: async (payload) => {
        const saved = await positionApi.create({ name: String(payload.name || "") });
        await loadCatalogs();
        return saved;
      },
      update: async (id, payload) => {
        const saved = await positionApi.update(id, { name: String(payload.name || "") });
        await loadCatalogs();
        return saved;
      },
      remove: async (id) => {
        await positionApi.remove(id);
        await loadCatalogs();
      },
    },
    confirmDeleteLabel: (row) => `должность «${row.name}»`,
  };

  return (
    <section>
      <div className="page-header page-header-stripe">
        <div>
          <span className="eyebrow">Администрирование</span>
          <h1>Сотрудники и должности</h1>
          <p className="page-description">Персонал закреплённых ломбардов доступен управляющему ломбардом.</p>
        </div>
      </div>

      <div className="dictionary-tabs" role="tablist" aria-label="Административные реестры">
        <button className={`dictionary-tab ${activeTab === "employees" ? "dictionary-tab-active" : ""}`} onClick={() => setActiveTab("employees")}>Сотрудники</button>
        <button className={`dictionary-tab ${activeTab === "positions" ? "dictionary-tab-active" : ""}`} onClick={() => setActiveTab("positions")}>Должности</button>
      </div>

      {activeTab === "employees" ? (
        <>
          {error && <div className="form-error" role="alert">{error}</div>}
          <DataTable
            columns={employeeColumns}
            rows={employees}
            rowKey={(row) => row.employeeId}
            pageSize={PAGE_SIZE}
            searchPlaceholder="Поиск по сотруднику, ломбарду или должности"
            searchValue={search}
            onSearchChange={setSearch}
            serverSearch
            toolbarRight={<button className="button button-primary" onClick={openCreate}>Добавить сотрудника</button>}
            renderRowActions={(row) => <div className="table-actions"><button className="button button-secondary" onClick={() => openEdit(row)}>Изменить</button><button className="button button-danger" onClick={() => void deleteEmployee(row)}>Удалить</button></div>}
            emptyLabel={loading ? "Загрузка реестра…" : "Сотрудники не найдены"}
          />
          <div className="pagination" aria-label="Пагинация сотрудников">
            <span>Всего: {totalElements}</span>
            <div className="pagination-pages">
              <button className="pagination-button" disabled={page === 0 || loading} onClick={() => void loadEmployees(page - 1, search)}>Назад</button>
              <span className="pagination-dots">Страница {totalPages ? page + 1 : 0} из {totalPages}</span>
              <button className="pagination-button" disabled={page + 1 >= totalPages || loading} onClick={() => void loadEmployees(page + 1, search)}>Далее</button>
            </div>
          </div>
        </>
      ) : <ResourceCrudPage key={positions.map((position) => position.id).join("-")} config={positionConfig} />}

      {draft && <Modal
        title={editing ? "Редактирование сотрудника" : "Новый сотрудник"}
        description={editing ? "Обновите сведения сотрудника и сохраните изменения." : "Сначала закрепите сотрудника за ломбардом и должностью, затем заполните личные данные."}
        className="employee-modal"
        onClose={() => { if (!saving) { setDraft(null); setEditing(null); } }}
        footer={<><button className="button button-secondary" disabled={saving} onClick={() => { setDraft(null); setEditing(null); }}>Отмена</button><button className="button button-primary" disabled={saving} onClick={() => void saveEmployee()}>{saving ? "Сохранение…" : "Сохранить"}</button></>}
      >
        <div className="employee-form">
          <section className="employee-form-section">
            <div className="form-section-title"><span>01</span><div><h3>Рабочее место</h3><p>Определяет ломбард и роль сотрудника в реестре.</p></div></div>
            <div className="form-grid employee-form-grid">
              <div className="field"><label>Ломбард <em>*</em></label><select value={draft.pawnshopId || ""} onChange={(event) => updateDraft("pawnshopId", Number(event.target.value))}><option value="">Выберите ломбард</option>{pawnshops.map((shop) => <option key={shop.id} value={shop.id}>{shop.name}</option>)}</select></div>
              <div className="field"><label>Должность <em>*</em></label><select value={draft.positionId || ""} onChange={(event) => updateDraft("positionId", Number(event.target.value))}><option value="">Выберите должность</option>{positions.map((position) => <option key={position.id} value={position.id}>{position.name}</option>)}</select></div>
            </div>
          </section>
          <section className="employee-form-section">
            <div className="form-section-title"><span>02</span><div><h3>Личные данные</h3><p>Полное имя и дата приёма на работу.</p></div></div>
            <div className="form-grid employee-form-grid">
              <div className="field"><label>Фамилия <em>*</em></label><input autoFocus value={draft.lastName || ""} onChange={(event) => updateDraft("lastName", event.target.value)} /></div>
              <div className="field"><label>Имя <em>*</em></label><input value={draft.firstName || ""} onChange={(event) => updateDraft("firstName", event.target.value)} /></div>
              <div className="field"><label>Отчество <small>необязательно</small></label><input value={draft.middleName || ""} onChange={(event) => updateDraft("middleName", event.target.value)} /></div>
              <div className="field"><label>Дата приёма <em>*</em></label><input type="date" value={draft.hireDate || ""} onChange={(event) => updateDraft("hireDate", event.target.value)} /></div>
            </div>
          </section>
          <section className="employee-form-section employee-form-section-last">
            <div className="form-section-title"><span>03</span><div><h3>Контакты</h3><p>Используются для связи и внутреннего учёта.</p></div></div>
            <div className="form-grid employee-form-grid">
              <div className="field"><label>Телефон <small>необязательно</small></label><input type="tel" placeholder="+7 000 000-00-00" value={draft.phone || ""} onChange={(event) => updateDraft("phone", event.target.value)} /></div>
              <div className="field"><label>Адрес <em>*</em></label><input value={draft.address || ""} onChange={(event) => updateDraft("address", event.target.value)} /></div>
            </div>
          </section>
        </div>
      </Modal>}
    </section>
  );
}
