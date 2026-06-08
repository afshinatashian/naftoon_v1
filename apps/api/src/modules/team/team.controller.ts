import { Request, Response, NextFunction } from 'express';
import * as teamService from './team.service.js';

export async function listTeam(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await teamService.listTeamMembers(req.query as any);
    res.json({ success: true, data: result.data, meta: result.meta });
  } catch (err) {
    next(err);
  }
}

export async function getTeam(req: Request, res: Response, next: NextFunction) {
  try {
    const member = await teamService.getTeamMemberById(Number(req.params['id']));
    res.json({ success: true, data: member });
  } catch (err) {
    next(err);
  }
}

export async function createTeam(req: Request, res: Response, next: NextFunction) {
  try {
    const member = await teamService.createTeamMember(req.body);
    res.status(201).json({ success: true, data: member });
  } catch (err) {
    next(err);
  }
}

export async function updateTeam(req: Request, res: Response, next: NextFunction) {
  try {
    const member = await teamService.updateTeamMember(Number(req.params['id']), req.body);
    res.json({ success: true, data: member });
  } catch (err) {
    next(err);
  }
}

export async function deleteTeam(req: Request, res: Response, next: NextFunction) {
  try {
    const member = await teamService.deleteTeamMember(Number(req.params['id']));
    res.json({ success: true, data: member });
  } catch (err) {
    next(err);
  }
}
