import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

function hasDangerousKey(obj: any): boolean {
  if (!obj || typeof obj !== 'object') return false;
  for (const k of Object.keys(obj)) {
    if (k.startsWith('$') || k.includes('.')) return true;
    if (hasDangerousKey(obj[k])) return true;
  }
  return false;
}

export function validate(schema: any) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (hasDangerousKey(req.body) || hasDangerousKey(req.query) || hasDangerousKey(req.params)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid input' } });
    }
    try {
      let zodSchema: any;
      if (typeof schema?.parse === 'function') {
        zodSchema = schema;
      } else {
        const shape: any = {};
        if (schema.body) shape.body = schema.body;
        if (schema.query) shape.query = schema.query;
        if (schema.params) shape.params = schema.params;
        zodSchema = z.object(shape);
      }
      const parsed = zodSchema.parse({ body: req.body, query: req.query, params: req.params });
      if (parsed.body) req.body = parsed.body;
      if (parsed.query) req.query = parsed.query;
      if (parsed.params) req.params = parsed.params;
      next();
    } catch (e: any) {
      const msg = e?.issues?.map((i: any) => i.message).join(', ') || 'Validation error';
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: msg } });
    }
  };
}