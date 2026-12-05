import api from "@/api/client";

import type {
  Pawnshop,
  PawnshopRequest,
} from "@/types/pawnshop";

export interface PawnshopPage {
  content: Pawnshop[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface PawnshopOption {
  id: number;
  name: string;
}

export const pawnshopApi = {

  /**
   * Lightweight, scope-filtered list for operation forms. The endpoint never
   * grants the caller a registry page; PostgreSQL RLS returns only assigned
   * organizations for operational accounts.
   */
  getOptions: async (): Promise<PawnshopOption[]> => {
    const response = await api.get<PawnshopOption[]>("/pawnshops/options");
    return response.data;
  },

  getById: async (id: number): Promise<Pawnshop> => {
    const response = await api.get<Pawnshop>(`/pawnshops/${id}`);
    return response.data;
  },

  getPage: async (
      page = 0,
      size = 50,
      search?: string
  ): Promise<PawnshopPage> => {

    const response =
        await api.get<PawnshopPage>(
            "/pawnshops/page",
            {
              params: {
                page,
                size,
                search: search || undefined,
              },
            }
        );

    return response.data;
  },


  create: async (
      data: PawnshopRequest
  ): Promise<Pawnshop> => {

    const response =
        await api.post<Pawnshop>(
            "/pawnshops",
            data
        );

    return response.data;
  },


  update: async (
      id: number,
      data: PawnshopRequest
  ): Promise<Pawnshop> => {

    const response =
        await api.put<Pawnshop>(
            `/pawnshops/${id}`,
            data
        );

    return response.data;
  },


  remove: async (
      id: number
  ): Promise<void> => {

    await api.delete(
        `/pawnshops/${id}`
    );
  },
};
