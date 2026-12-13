import { Router, Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';

export function createAuthRouter(authService: AuthService): Router {
  const router = Router();

  router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await authService.register(req.body ?? {});
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await authService.login(req.body ?? {});
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
