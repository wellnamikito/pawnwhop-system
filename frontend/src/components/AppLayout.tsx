import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationContext";
import type { Role } from "@/types/auth";

const roleLabels: Record<Role, string> = {
  ASSESSOR_CASHIER: "Оценщик-кассир",
  PAWNSHOP_MANAGER: "Управляющий ломбардом",
  OWNER: "Владелец",
  CITY_ANALYST: "Аналитик городского реестра",
  REGISTRAR: "Регистратор городского реестра",
};

type NavigationItem = {
  label: string;
  to: string;
  resource: "loans" | "clients" | "pawnshops" | "owners" | "employees" | "accessScopes" | "reports" | "dataArchitecture";
};

type NavigationGroup = {
  label: string;
  items: NavigationItem[];
};

/* Navigation is a description of a workplace, not a dump of every entity.
 * Backend and PostgreSQL still enforce all permissions independently. */
const navigationByRole: Record<Role, NavigationGroup[]> = {
  ASSESSOR_CASHIER: [
    { label: "Операции", items: [
      { label: "Ссуды и залоги", to: "/loans", resource: "loans" },
      { label: "Клиенты", to: "/clients", resource: "clients" },
    ] },
    { label: "Контроль", items: [
      { label: "Рабочие запросы", to: "/reports", resource: "reports" },
    ] },
  ],
  PAWNSHOP_MANAGER: [
    { label: "Операции", items: [
      { label: "Ссуды и залоги", to: "/loans", resource: "loans" },
      { label: "Клиенты", to: "/clients", resource: "clients" },
      { label: "Сотрудники", to: "/employees", resource: "employees" },
    ] },
    { label: "Контроль", items: [
      { label: "Отчёты ломбарда", to: "/reports", resource: "reports" },
    ] },
  ],
  OWNER: [
    { label: "Портфель", items: [
      { label: "Мои ломбарды", to: "/pawnshops", resource: "pawnshops" },
      { label: "Отчёты портфеля", to: "/reports", resource: "reports" },
    ] },
  ],
  CITY_ANALYST: [
    { label: "Городской реестр", items: [
      { label: "Аналитика и отчёты", to: "/reports", resource: "reports" },
      { label: "Архитектура данных", to: "/data-architecture", resource: "dataArchitecture" },
    ] },
  ],
  REGISTRAR: [
    { label: "Городской реестр", items: [
      { label: "Ломбарды", to: "/pawnshops", resource: "pawnshops" },
      { label: "Владельцы", to: "/owners", resource: "owners" },
      { label: "Рабочие области", to: "/access-scopes", resource: "accessScopes" },
    ] },
  ],
};

export function AppLayout() {
  const { user, logout, can } = useAuth();
  const { browserPermission, notify, requestBrowserPermission } = useNotifications();
  const navigate = useNavigate();

  function exit() {
    logout();
    navigate("/login");
  }

  async function enableBrowserNotifications() {
    const permission = await requestBrowserPermission();
    if (permission === "granted") {
      notify("Браузерные уведомления включены", "success");
    } else if (permission === "denied") {
      notify("Браузер заблокировал уведомления. Разрешите их в настройках сайта.", "error");
    }
  }

  return (
      <div className="app-shell">
        <aside className="sidebar">
          <div className="brand"><span className="brand-mark" aria-hidden>P</span>Pawnhop<span>Реестр ломбардов</span></div>

          <nav className="navigation" aria-label="Основная навигация">
            <div className="nav-group">
              <span className="nav-group-label">Рабочее место</span>
              <NavLink to="/" end>Панель роли</NavLink>
            </div>
            {user && navigationByRole[user.role].map((group) => {
              const items = group.items.filter((item) => can(item.resource, "view"));
              if (!items.length) return null;
              return <div className="nav-group" key={group.label}>
                <span className="nav-group-label">{group.label}</span>
                {items.map((item) => <NavLink key={item.to} to={item.to}>{item.label}</NavLink>)}
              </div>;
            })}
          </nav>

          <div className="profile">
            <strong>{user?.username}</strong>
            <span>{user && roleLabels[user.role]}</span>
            {browserPermission !== "unsupported" && <button className="profile-notification-toggle" type="button" onClick={() => void enableBrowserNotifications()} disabled={browserPermission === "denied" || browserPermission === "granted"}>
              {browserPermission === "granted" ? "Уведомления включены" : browserPermission === "denied" ? "Уведомления заблокированы" : "Включить уведомления"}
            </button>}
            <button className="button button-secondary" onClick={exit}>
              Выйти
            </button>
          </div>
        </aside>

        <main className="main-content">
          <Outlet />
        </main>
      </div>
  );
}
