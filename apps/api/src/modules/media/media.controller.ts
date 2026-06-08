import path from 'path';
import { Request, Response, NextFunction } from 'express';
import * as mediaService from './media.service.js';

export async function uploadSingle(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) throw new Error('No file uploaded');
    const { altText, folder } = req.body as { altText?: string; folder?: string };
    const asset = await mediaService.uploadFile(req.file, req.user?.id, altText, folder);
    res.status(201).json({ success: true, data: asset });
  } catch (err) {
    next(err);
  }
}

export async function uploadMultiple(req: Request, res: Response, next: NextFunction) {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files?.length) throw new Error('No files uploaded');
    const { folder } = req.body as { folder?: string };
    const assets = await mediaService.uploadFiles(files, req.user?.id, folder);
    res.status(201).json({ success: true, data: assets });
  } catch (err) {
    next(err);
  }
}

export async function listMedia(req: Request, res: Response, next: NextFunction) {
  try {
    const {
      page = '1',
      limit = '20',
      folder,
      mimeType,
      search,
      sortBy,
      order,
    } = req.query as Record<string, string>;
    const result = await mediaService.listMedia({
      page: Number(page),
      limit: Number(limit),
      folder,
      mimeType,
      search,
      sortBy: (sortBy as 'createdAt' | 'size' | 'originalName') || 'createdAt',
      order: (order as 'asc' | 'desc') || 'desc',
    });
    // Use { data, meta } envelope to match the rest of the API.
    res.json({ success: true, data: result.items, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getMedia(req: Request, res: Response, next: NextFunction) {
  try {
    const asset = await mediaService.getMediaById(Number(req.params['id']));
    res.json({ success: true, data: asset });
  } catch (err) {
    next(err);
  }
}

export async function getMediaUsage(req: Request, res: Response, next: NextFunction) {
  try {
    const usage = await mediaService.findMediaUsage(Number(req.params['id']));
    res.json({ success: true, data: usage });
  } catch (err) {
    next(err);
  }
}

export async function updateMedia(req: Request, res: Response, next: NextFunction) {
  try {
    const asset = await mediaService.updateMedia(Number(req.params['id']), req.body);
    res.json({ success: true, data: asset });
  } catch (err) {
    next(err);
  }
}

export async function deleteMedia(req: Request, res: Response, next: NextFunction) {
  try {
    const force = String(req.query['force'] ?? '') === 'true';
    const result = await mediaService.deleteMedia(Number(req.params['id']), force);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function bulkDelete(req: Request, res: Response, next: NextFunction) {
  try {
    const { ids, force } = (req.body ?? {}) as { ids?: number[]; force?: boolean };
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new Error('ids must be a non-empty array of integers');
    }
    const results = await mediaService.deleteManyMedia(ids.map(Number), !!force);
    res.json({ success: true, data: results });
  } catch (err) {
    next(err);
  }
}

export async function scanOrphans(req: Request, res: Response, next: NextFunction) {
  try {
    const { folder } = (req.body ?? {}) as { folder?: string };
    const result = await mediaService.scanAndImport({ folder });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function importStatic(req: Request, res: Response, next: NextFunction) {
  try {
    // Imports the apps/web/assets/* directory into the Media library.
    // Run once after deploy or any time new static assets are added.
    const webAssetsDir = path.resolve(process.cwd(), '..', 'web', 'assets');
    const result = await mediaService.importStaticDirectory(webAssetsDir, 'static');
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
