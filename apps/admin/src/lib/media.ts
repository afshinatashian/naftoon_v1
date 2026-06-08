import { api, type ApiEnvelope } from './api';

export interface MediaAsset {
  id: number;
  url: string;
  filename: string;
  mimeType: string;
  size: number;
  altText?: string | null;
  folder?: string | null;
  createdAt: string;
}

export async function uploadImage(file: File, opts: { altText?: string; folder?: string } = {}): Promise<MediaAsset> {
  const fd = new FormData();
  fd.append('file', file);
  if (opts.altText) fd.append('altText', opts.altText);
  if (opts.folder) fd.append('folder', opts.folder);
  const res = await api.post<ApiEnvelope<MediaAsset>>('/media/upload', fd);
  return res.data;
}
