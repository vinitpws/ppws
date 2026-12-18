export interface ApiResponse<T = any> {
  success: boolean;
  status?: "success" | "error" | string;
  message?: string;
  data?: T;
  error?: any;
  statusCode?: number;
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface ApiError {
  message: string;
  statusCode?: number;
  errors?: Record<string, string[]>;
}
