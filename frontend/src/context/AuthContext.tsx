import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import { authApi } from "@/api/auth";

import type {
  Action,
  AppUser,
  Resource,
  Role,
} from "@/types/auth";


/* Матрица построена вокруг рабочих функций ломбарда. API и RLS повторяют
 * эти запреты, поэтому сокрытие пунктов меню не является защитой само по себе. */
const permissions: Record<
  Role,
  Record<Resource, Action[]>
> = {

  ASSESSOR_CASHIER: {
    dashboard: ["view"],
    loans: ["view", "create", "edit"],
    clients: ["view", "create", "edit"],
    // The pawnshop is an operational context, not a registry the cashier
    // manages. It is supplied by the server-side scope in forms and reports.
    pawnshops: [],
    owners: [],
    employees: [],
    accessScopes: [],
    dictionaries: [],
    reports: ["view"],
    dataArchitecture: [],
    users: [],
  },

  PAWNSHOP_MANAGER: {
    dashboard: ["view"],
    loans: ["view", "create", "edit"],
    clients: ["view", "create", "edit"],
    pawnshops: [],
    owners: [],
    employees: ["view", "create", "edit", "delete"],
    accessScopes: [],
    dictionaries: [],
    reports: ["view"],
    dataArchitecture: [],
    users: [],
  },

  OWNER: {
    dashboard: ["view"],
    loans: [],
    clients: [],
    pawnshops: ["view"],
    owners: [],
    employees: [],
    accessScopes: [],
    dictionaries: [],
    reports: ["view"],
    dataArchitecture: [],
    users: [],
  },

  CITY_ANALYST: {
    dashboard: ["view"],
    loans: [],
    clients: [],
    pawnshops: [],
    owners: [],
    employees: [],
    accessScopes: [],
    dictionaries: [],
    reports: ["view"],
    dataArchitecture: ["view"],
    users: [],
  },

  REGISTRAR: {
    dashboard: ["view"],
    loans: [],
    clients: [],
    pawnshops: ["view", "create", "edit"],
    owners: ["view", "create", "edit"],
    employees: [],
    accessScopes: ["view", "create", "delete"],
    dictionaries: [],
    reports: [],
    dataArchitecture: [],
    users: [],
  },
};


interface AuthContextValue {

  user: AppUser | null;

  loading: boolean;

  login: (
    username: string,
    password: string
  ) => Promise<void>;

  logout: () => void;

  can: (
    resource: Resource,
    action: Action
  ) => boolean;
}


const AuthContext =
  createContext<AuthContextValue | null>(null);


export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {

  const [user, setUser] =
    useState<AppUser | null>(null);

  const [loading, setLoading] =
    useState(true);


  /*
   * Восстановление авторизации
   * после перезагрузки страницы.
   */
  useEffect(() => {

    const token =
      localStorage.getItem(
        "auth_token"
      );

    const savedUser =
      localStorage.getItem(
        "auth_user"
      );


    if (!token || !savedUser) {

      setLoading(false);

      return;
    }


    authApi
      .me()

      .then((currentUser) => {

        setUser(currentUser);

        localStorage.setItem(
          "auth_user",
          JSON.stringify(currentUser)
        );

      })

      .catch(() => {

        localStorage.removeItem(
          "auth_token"
        );

        localStorage.removeItem(
          "auth_user"
        );

        setUser(null);

      })

      .finally(() => {

        setLoading(false);

      });

  }, []);


  /*
   * Авторизация пользователя.
   */
  async function login(
    username: string,
    password: string
  ) {

    const {
      token,
      user: loggedInUser,
    } = await authApi.login(
      username,
      password
    );


    localStorage.setItem(
      "auth_token",
      token
    );


    localStorage.setItem(
      "auth_user",
      JSON.stringify(loggedInUser)
    );


    setUser(loggedInUser);
  }


  /*
   * Выход пользователя.
   */
  function logout() {

    localStorage.removeItem(
      "auth_token"
    );

    localStorage.removeItem(
      "auth_user"
    );


    setUser(null);
  }


  /*
   * Проверка права пользователя.
   *
   * Пример:
   *
   * can("dictionaries", "create")
   *
   * REGISTRAR -> false (справочники не редактируются в этой модели)
   */
  function can(
    resource: Resource,
    action: Action
  ): boolean {

    if (!user) {
      return false;
    }


    const rolePermissions =
      permissions[user.role];


    /*
     * Защита от неизвестной роли.
     */
    if (!rolePermissions) {
      return false;
    }


    const resourcePermissions =
      rolePermissions[resource];


    /*
     * Защита от неизвестного ресурса.
     */
    if (!resourcePermissions) {
      return false;
    }


    return resourcePermissions.includes(
      action
    );
  }


  return (

    <AuthContext.Provider

      value={{
        user,
        loading,
        login,
        logout,
        can,
      }}

    >

      {children}

    </AuthContext.Provider>

  );
}


export function useAuth() {

  const context =
    useContext(AuthContext);


  if (!context) {

    throw new Error(
      "useAuth должен использоваться внутри AuthProvider"
    );

  }


  return context;
}
