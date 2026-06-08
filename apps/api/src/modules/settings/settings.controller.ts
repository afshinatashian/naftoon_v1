import { Request, Response, NextFunction } from 'express';
import * as settingsService from './settings.service.js';

export async function getPublic(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await settingsService.getPublicSettings();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getAll(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await settingsService.getAllSettings();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await settingsService.updateSettings(req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
