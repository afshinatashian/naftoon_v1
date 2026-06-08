import { Request, Response, NextFunction } from 'express';
import * as articlesService from './articles.service.js';

export async function listArticles(req: Request, res: Response, next: NextFunction) {
  try {
    const isAdmin = req.user
      ? ['SUPER_ADMIN', 'ADMIN', 'EDITOR'].includes(req.user.role)
      : false;
    const result = await articlesService.listArticles(req.query as unknown as Parameters<typeof articlesService.listArticles>[0], isAdmin);
    res.json({ success: true, data: result.items, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getArticleBySlug(req: Request, res: Response, next: NextFunction) {
  try {
    const article = await articlesService.getArticleBySlug(
      req.params['slug'] as string,
      req.user?.id,
    );
    res.json({ success: true, data: article });
  } catch (err) {
    next(err);
  }
}

export async function getArticleById(req: Request, res: Response, next: NextFunction) {
  try {
    const article = await articlesService.getArticleById(Number(req.params['id']));
    res.json({ success: true, data: article });
  } catch (err) {
    next(err);
  }
}

export async function createArticle(req: Request, res: Response, next: NextFunction) {
  try {
    const article = await articlesService.createArticle(req.body, req.user!.id);
    res.status(201).json({ success: true, data: article });
  } catch (err) {
    next(err);
  }
}

export async function updateArticle(req: Request, res: Response, next: NextFunction) {
  try {
    const article = await articlesService.updateArticle(
      Number(req.params['id']),
      req.body,
      req.user!.id,
      req.user!.role,
    );
    res.json({ success: true, data: article });
  } catch (err) {
    next(err);
  }
}

export async function changeArticleStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await articlesService.changeArticleStatus(
      Number(req.params['id']),
      req.body.status,
      req.user!.id,
      req.user!.role,
    );
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function deleteArticle(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await articlesService.softDeleteArticle(Number(req.params['id']));
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getRSSFeed(req: Request, res: Response, next: NextFunction) {
  try {
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const rss = await articlesService.generateRSS(
      process.env['FRONTEND_URL'] ?? baseUrl,
    );
    res.set('Content-Type', 'application/rss+xml; charset=utf-8');
    res.send(rss);
  } catch (err) {
    next(err);
  }
}
