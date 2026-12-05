export interface Employee {
  employeeId: number;
  pawnshopId: number;
  lastName: string;
  firstName: string;
  middleName?: string | null;
  address: string;
  positionId: number;
  phone?: string | null;
  hireDate: string;
}

export interface EmployeeRequest {
  pawnshopId: number;
  lastName: string;
  firstName: string;
  middleName?: string | null;
  address: string;
  positionId: number;
  phone?: string | null;
  hireDate: string;
}

export interface EmployeePage {
  content: Employee[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
