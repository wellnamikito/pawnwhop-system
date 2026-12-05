import api from "@/api/client";
import type { Employee, EmployeePage, EmployeeRequest } from "@/types/employee";

export const employeeApi = {
  async getPage(page = 0, size = 25, search?: string): Promise<EmployeePage> {
    const response = await api.get<EmployeePage>("/employees/page", {
      params: { page, size, search: search?.trim() || undefined },
    });
    return response.data;
  },

  async create(data: EmployeeRequest): Promise<Employee> {
    const response = await api.post<Employee>("/employees", data);
    return response.data;
  },

  async update(id: number, data: EmployeeRequest): Promise<Employee> {
    const response = await api.put<Employee>(`/employees/${id}`, data);
    return response.data;
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/employees/${id}`);
  },
};
