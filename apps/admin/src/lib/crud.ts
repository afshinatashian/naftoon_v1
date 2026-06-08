import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { api, type ApiEnvelope } from './api';

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  order?: 'asc' | 'desc';
  [key: string]: unknown;
}

export interface ListResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ResourceConfig {
  resource: string;
  path?: string;
}

export function createResourceHooks<TItem extends { id: number }, TCreate = Partial<TItem>, TUpdate = Partial<TItem>>(
  config: ResourceConfig,
) {
  const path = config.path ?? `/${config.resource}`;
  const keys = {
    all: [config.resource] as const,
    list: (params: ListParams) => [config.resource, 'list', params] as const,
    detail: (id: number) => [config.resource, 'detail', id] as const,
  };

  function useList(params: ListParams = {}) {
    return useQuery({
      queryKey: keys.list(params),
      queryFn: async (): Promise<ListResult<TItem>> => {
        const json = await api.get<ApiEnvelope<TItem[]>>(path, {
          query: {
            page: params.page ?? 1,
            limit: params.limit ?? 20,
            ...Object.fromEntries(
              Object.entries(params)
                .filter(([k]) => !['page', 'limit'].includes(k))
                .filter(([, v]) => v !== undefined && v !== null && v !== '')
                .map(([k, v]) => [k, String(v)]),
            ),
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

  function useOne(id: number | null | undefined) {
    return useQuery({
      queryKey: id ? keys.detail(id) : [config.resource, 'detail', 'null'],
      queryFn: async () => {
        if (!id) throw new Error('no id');
        const json = await api.get<ApiEnvelope<TItem>>(`${path}/${id}`);
        return json.data;
      },
      enabled: !!id,
    });
  }

  function useCreate() {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: async (input: TCreate) => {
        const json = await api.post<ApiEnvelope<TItem>>(path, input);
        return json.data;
      },
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: keys.all });
      },
    });
  }

  function useUpdate(id: number) {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: async (input: TUpdate) => {
        const json = await api.put<ApiEnvelope<TItem>>(`${path}/${id}`, input);
        return json.data;
      },
      onSuccess: (data) => {
        qc.setQueryData(keys.detail(id), data);
        qc.invalidateQueries({ queryKey: keys.all, exact: false, refetchType: 'none' });
      },
    });
  }

  function useDelete() {
    const qc = useQueryClient();
    return useMutation({
      mutationFn: async (id: number) => {
        await api.delete<ApiEnvelope<unknown>>(`${path}/${id}`);
        return id;
      },
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: keys.all });
      },
    });
  }

  return { keys, useList, useOne, useCreate, useUpdate, useDelete, path };
}
