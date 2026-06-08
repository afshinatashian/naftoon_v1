import { Request, Response, NextFunction } from 'express';
import * as testimonialsService from './testimonials.service.js';

export async function listTestimonials(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await testimonialsService.listTestimonials(req.query as any);
    res.json({ success: true, data: result.data, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getTestimonial(req: Request, res: Response, next: NextFunction) {
  try {
    const testimonial = await testimonialsService.getTestimonialById(Number(req.params['id']));
    res.json({ success: true, data: testimonial });
  } catch (err) {
    next(err);
  }
}

export async function createTestimonial(req: Request, res: Response, next: NextFunction) {
  try {
    const testimonial = await testimonialsService.createTestimonial(req.body);
    res.status(201).json({ success: true, data: testimonial });
  } catch (err) {
    next(err);
  }
}

export async function updateTestimonial(req: Request, res: Response, next: NextFunction) {
  try {
    const testimonial = await testimonialsService.updateTestimonial(Number(req.params['id']), req.body);
    res.json({ success: true, data: testimonial });
  } catch (err) {
    next(err);
  }
}

export async function deleteTestimonial(req: Request, res: Response, next: NextFunction) {
  try {
    const testimonial = await testimonialsService.deleteTestimonial(Number(req.params['id']));
    res.json({ success: true, data: testimonial });
  } catch (err) {
    next(err);
  }
}
