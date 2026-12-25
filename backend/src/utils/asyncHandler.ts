import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** Express 4 ne capture pas les promesses rejetees : on les transmet a errorHandler. */
export const asyncHandler =
  (fn: (req: any, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req: Request, res, next) => {
    fn(req, res, next).catch(next);
  };
