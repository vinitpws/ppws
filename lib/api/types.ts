export interface ApiResponse<T = any> {
  success: boolean;
  status?: string;
  message?: string;
  data?: T;
  error?: any;
  errors?: Record<string, any>;
  statusCode?: number;
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  status?: string;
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
