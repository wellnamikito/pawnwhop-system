import { NavLink } from "react-router-dom";

import { useAuth } from "@/context/AuthContext";

/** Local navigation keeps correction work next to the client registry. */
export function ClientWorkspaceTabs() {
  const { can } = useAuth();

  return <nav className="client-workspace-tabs" aria-label="Работа с клиентами">
    <NavLink end to="/clients">Реестр клиентов</NavLink>
    {can("clients", "edit") && <NavLink to="/clients/corrections">Корректировка данных</NavLink>}
  </nav>;
}
