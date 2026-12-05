export type Role =
    | "ASSESSOR_CASHIER"
    | "PAWNSHOP_MANAGER"
    | "OWNER"
    | "CITY_ANALYST"
    | "REGISTRAR";

export type Resource =
    | "dashboard"
    | "loans"
    | "clients"
    | "pawnshops"
    | "owners"
    | "employees"
    | "accessScopes"
    | "dictionaries"
    | "reports"
    | "dataArchitecture"
    | "users";

export type Action = "view" | "create" | "edit" | "delete";

export interface AppUser {
    username: string;
    role: Role;
}
