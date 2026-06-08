import { Request, Response, NextFunction } from 'express';
import * as servicesService from './services.service.js';

export async function listServices(req: Request, res: Response, next: NextFunction) {
  try {
    const isAdmin = req.user ? ['SUPER_ADMIN', 'ADMIN'].includes(req.user.role) : false;
    const result = await servicesService.listServices(req.query as any, isAdmin);
    res.json({ success: true, data: result.data, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getServiceBySlug(req: Request, res: Response, next: NextFunction) {
  try {
    const slug = Array.isArray(req.params['slug']) ? req.params['slug'][0] : req.params['slug'];
    const service = await servicesService.getServiceBySlug(slug);
    res.json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
}

export async function getService(req: Request, res: Response, next: NextFunction) {
  try {
    const service = await servicesService.getServiceById(Number(req.params['id']));
    res.json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
}

export async function createService(req: Request, res: Response, next: NextFunction) {
  try {
    const service = await servicesService.createService(req.body);
    res.status(201).json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
}

export async function updateService(req: Request, res: Response, next: NextFunction) {
  try {
    const service = await servicesService.updateService(Number(req.params['id']), req.body);
    res.json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
}

export async function deleteService(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await servicesService.softDeleteService(Number(req.params['id']));
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function createCaseStudy(req: Request, res: Response, next: NextFunction) {
  try {
    const cs = await servicesService.createCaseStudy(Number(req.params['id']), req.body);
    res.status(201).json({ success: true, data: cs });
  } catch (err) {
    next(err);
  }
}

export async function updateCaseStudy(req: Request, res: Response, next: NextFunction) {
  try {
    const cs = await servicesService.updateCaseStudy(
      Number(req.params['id']),
      Number(req.params['csId']),
      req.body,
    );
    res.json({ success: true, data: cs });
  } catch (err) {
    next(err);
  }
}

export async function deleteCaseStudy(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await servicesService.deleteCaseStudy(
      Number(req.params['id']),
      Number(req.params['csId']),
    );
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
