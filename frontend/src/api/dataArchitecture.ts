import api from "@/api/client";

export type PartitionLabStatus = {
  sourceRows: number;
  rangeRows: number;
  listRows: number;
  baselineRows: number;
  refreshedAt: string;
};

export const dataArchitectureApi = {
  getPartitioningStatus: () => api.get<PartitionLabStatus>("/data-architecture/partitioning").then((response) => response.data),
};
