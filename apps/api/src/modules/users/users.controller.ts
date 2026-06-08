import { Request, Response, NextFunction } from 'express';
import * as usersService from './users.service.js';

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await usersService.listUsers(req.query as never);
    res.json({ success: true, data: result.users, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await usersService.getUserById(Number(req.params['id']));
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await usersService.updateUser(Number(req.params['id']), req.body);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function deactivate(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await usersService.deactivateUser(Number(req.params['id']), req.user!.id);
    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}
