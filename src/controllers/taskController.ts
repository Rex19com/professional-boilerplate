import { Request, Response } from 'express';
import { TaskService } from '../services/taskService';
import { sendSuccess, sendCreated, sendNoContent } from '../utils/response';

export class TaskController {
    static async getAll(req: Request, res: Response) {
        const tasks = await TaskService.findAll(
            res.locals.currentUserId,
            res.locals.currentUserRole
        );
        sendSuccess(res, tasks);
    }

    static async create(req: Request, res: Response) {
        const task = await TaskService.create(res.locals.currentUserId, req.body);
        sendCreated(res, task, 'Task created successfully');
    }

    static async update(req: Request, res: Response) {
        const task = await TaskService.update(
            Number(req.params.id),
            res.locals.currentUserId,
            res.locals.currentUserRole,
            req.body
        );
        sendSuccess(res, task, 'Task updated successfully');
    }

    static async delete(req: Request, res: Response) {
        await TaskService.delete(
            Number(req.params.id),
            res.locals.currentUserId,
            res.locals.currentUserRole
        );
        sendNoContent(res);
    }
}