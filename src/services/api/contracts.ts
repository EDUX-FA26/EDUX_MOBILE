export interface ApiPage<T> {
  success: boolean;
  data: T[];
  pagination: { page: number; limit: number; total: number; totalPages?: number };
}

export interface Notice {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string | null;
}

export interface SchoolSearchResult {
  id: string;
  type: 'class' | 'assignment' | 'material' | 'flashcard';
  title: string;
  description: string | null;
  subtitle: string | null;
  class_id: string | null;
}

export function getPageCount(pagination?: ApiPage<unknown>['pagination']) {
  if (!pagination || !Number.isFinite(pagination.limit) || pagination.limit <= 0) return 1;
  return Math.max(1, pagination.totalPages ?? Math.ceil(pagination.total / pagination.limit));
}
