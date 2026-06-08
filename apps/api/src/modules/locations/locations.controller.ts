import { Request, Response, NextFunction } from 'express';
import * as locationsService from './locations.service.js';

export async function listLocations(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await locationsService.listLocations(req.query as any);
    res.json({ success: true, data: result.data, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getLocation(req: Request, res: Response, next: NextFunction) {
  try {
    const location = await locationsService.getLocationById(Number(req.params['id']));
    res.json({ success: true, data: location });
  } catch (err) {
    next(err);
  }
}

export async function createLocation(req: Request, res: Response, next: NextFunction) {
  try {
    const location = await locationsService.createLocation(req.body);
    res.status(201).json({ success: true, data: location });
  } catch (err) {
    next(err);
  }
}

export async function updateLocation(req: Request, res: Response, next: NextFunction) {
  try {
    const location = await locationsService.updateLocation(Number(req.params['id']), req.body);
    res.json({ success: true, data: location });
  } catch (err) {
    next(err);
  }
}

export async function deleteLocation(req: Request, res: Response, next: NextFunction) {
  try {
    const location = await locationsService.deleteLocation(Number(req.params['id']));
    res.json({ success: true, data: location });
  } catch (err) {
    next(err);
  }
}
