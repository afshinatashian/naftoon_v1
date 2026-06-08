import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { api, type ApiEnvelope } from '@/lib/api';
import type { Article, ArticleCategory, ArticleInput, ArticleStatus } from './types';

interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: ArticleCategory;
  status?: ArticleStatus;
  sortBy?: 'publishedAt' | 'createdAt' | 'viewCount' | 'title';
  order?: 'asc' | 'desc';
}

interface ListResult {
  items: Article[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const articleKeys = {
  all: ['articles'] as const,
  list: (params: ListParams) => [...articleKeys.all, 'list', params] as const,
  detail: (id: number) => [...articleKeys.all, 'detail', id] as const,
};

export function useArticleList(params: ListParams) {
  return useQuery({
    queryKey: articleKeys.list(params),
    queryFn: async (): Promise<ListResult> => {
      const json = await api.get<ApiEnvelope<Article[]>>('/articles', {
        query: {
          page: params.page ?? 1,
          limit: params.limit ?? 20,
          search: params.search,
          category: params.category,
          status: params.status,
          sortBy: params.sortBy ?? 'createdAt',
          order: params.order ?? 'desc',
        },
      });
      return {
        items: json.data ?? [],
        total: json.meta?.total ?? json.data?.length ?? 0,
        page: json.meta?.page ?? 1,
        limit: json.meta?.limit ?? 20,
        totalPages: json.meta?.totalPages ?? 1,
      };
    },
    placeholderData: keepPreviousData,
  });
}

export function useArticle(id: number | null) {
  return useQuery({
    queryKey: id ? articleKeys.detail(id) : ['articles', 'detail', 'null'],
    queryFn: async () => {
      if (!id) throw new Error('no id');
      const json = await api.get<ApiEnvelope<Article>>(`/articles/${id}`);
      return json.data;
    },
    enabled: !!id,
  });
}

export function useCreateArticle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ArticleInput) => {
      const json = await api.post<ApiEnvelope<Article>>('/articles', input);
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: articleKeys.all });
    },
  });
}

export function useUpdateArticle(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: Partial<ArticleInput>) => {
      const json = await api.put<ApiEnvelope<Article>>(`/articles/${id}`, input);
      return json.data;
    },
    onSuccess: (data) => {
      qc.setQueryData(articleKeys.detail(id), data);
      qc.invalidateQueries({ queryKey: articleKeys.all, exact: false, refetchType: 'none' });
    },
  });
}

export function useChangeArticleStatus(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (status: ArticleStatus) => {
      const json = await api.patch<ApiEnvelope<Article>>(`/articles/${id}/status`, { status });
      return json.data;
    },
    onSuccess: (data) => {
      qc.setQueryData(articleKeys.detail(id), data);
      qc.invalidateQueries({ queryKey: articleKeys.all });
    },
  });
}

export function useDeleteArticle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete<ApiEnvelope<unknown>>(`/articles/${id}`);
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: articleKeys.all });
    },
  });
}
