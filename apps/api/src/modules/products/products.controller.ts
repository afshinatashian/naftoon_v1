import { Request, Response, NextFunction } from 'express';
import { AppError } from '../../middleware/error.middleware.js';
import * as productsService from './products.service.js';
import { compareProductsSchema } from './products.schema.js';

export async function listProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const isAdmin = req.user ? ['SUPER_ADMIN', 'ADMIN'].includes(req.user.role) : false;
    const result = await productsService.listProducts(req.query as any, isAdmin);
    res.json({ success: true, data: result.data, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function compareProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const idsParam = Array.isArray(req.query.ids) ? req.query.ids[0] : req.query.ids;
    const parsed = compareProductsSchema.safeParse({ ids: idsParam });
    if (!parsed.success) {
      throw new AppError(400, 'BAD_REQUEST', parsed.error.errors[0].message);
    }
    const products = await productsService.compareProducts(parsed.data.ids);
    res.json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
}

export async function getProductBySlug(req: Request, res: Response, next: NextFunction) {
  try {
    const slug = Array.isArray(req.params['slug']) ? req.params['slug'][0] : req.params['slug'];
    const product = await productsService.getProductBySlug(slug);
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

export async function getProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productsService.getProductById(Number(req.params['id']));
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

export async function getDatasheet(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await productsService.trackDatasheetDownload(Number(req.params['id']));
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productsService.createProduct(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await productsService.updateProduct(Number(req.params['id']), req.body);
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await productsService.softDeleteProduct(Number(req.params['id']));
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
