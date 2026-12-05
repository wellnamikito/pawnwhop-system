/*
 * Legacy adapter contracts.
 *
 * The paginated screens use the focused modules in this directory. These
 * interfaces are retained for the adapter layer, which maps the same backend
 * DTOs to the earlier schema-shaped models. Keeping the boundary explicit
 * prevents UI components from silently falling back to sample data.
 */
export interface PledgeItemType { item_type_id: number; type_name: string; }
export interface OwnershipType { ownership_type_id: number; type_name: string; }
export interface District { district_id: number; district_name: string; }
export interface OwnerType { owner_type_id: number; type_name: string; }
export interface SocialStatus { social_status_id: number; status_name: string; }

export interface Owner {
  owner_id: number;
  last_name: string;
  first_name: string;
  middle_name?: string | null;
  owner_type_id: number;
  phone?: string | null;
}

export interface Pawnshop {
  pawnshop_id: number;
  name: string;
  ownership_type_id: number;
  owner_id: number;
  district_id: number;
  address: string;
  phone?: string | null;
  opening_hour?: number | null;
  closing_hour?: number | null;
}

export interface Client {
  client_id: number;
  last_name: string;
  first_name: string;
  middle_name?: string | null;
  birth_date?: string | null;
  social_status_id?: number | null;
  address?: string | null;
  phone?: string | null;
}

export interface Loan {
  loan_id: number;
  pawnshop_id: number;
  client_id: number;
  amount: number;
  issue_date: string;
  return_date?: string | null;
  penalty_percent?: number | null;
  is_returned: boolean;
}

export interface LoanItem {
  loan_id: number;
  item_type_id: number;
  item_description?: string | null;
  item_value: number;
}

export type Role = "ASSESSOR_CASHIER" | "PAWNSHOP_MANAGER" | "OWNER" | "CITY_ANALYST" | "REGISTRAR";

export interface AppUser {
  username: string;
  full_name: string;
  role: Role;
}
