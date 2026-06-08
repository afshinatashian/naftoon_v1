import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';

/**
 * Generic Zod validation middleware factory.
 *
 * Usage in routes:
 *   router.post('/', validate(createArticleSchema), controller.create);
 *
 * Validates req.body, req.query, or req.params depending on the `source` param.
 * On validation failure, passes ZodError to the global error handler.
 */
export function validate(
  schema: ZodSchema,
  source: 'body' | 'query' | 'params' = 'body',
) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return next(result.error);
    }

    // Replace with parsed data (includes defaults, transforms, etc.)
    req[source] = result.data;
    next();
  };
}

/**
 * Validate multiple sources at once.
 *
 * Usage:
 *   router.get('/', validateMulti({ query: listSchema, params: idSchema }), controller.list);
 */
export function validateMulti(
  schemas: Partial<Record<'body' | 'query' | 'params', ZodSchema>>,
) {
  return (req: Request, _res: Response, next: NextFunction) => {
    for (const [source, schema] of Object.entries(schemas)) {
      if (!schema) continue;
      const result = schema.safeParse(req[source as 'body' | 'query' | 'params']);
      if (!result.success) {
        return next(result.error);
      }
      (req as unknown as Record<string, unknown>)[source] = result.data;
    }
    next();
  };
}
