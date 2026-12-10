import { Request, Response } from 'express';
import { AppDataSource } from '../config/data-source';
import { Task } from '../entities/Task';
import { User } from '../entities/User';

const repo = () => AppDataSource.getRepository(Task);
const PRIORITIES = ['low', 'medium', 'high'];

// Set by your requireUser / requireAdmin middleware
const getUserId = (res: Response): number => res.locals.currentUserId;

const isAdmin = async (res: Response): Promise<boolean> => {
    const user = await AppDataSource.getRepository(User).findOneBy({ id: getUserId(res) });
    return user?.role === 'admin';
};

const toDto = (t: Task) => ({
    id: t.id,
    title: t.title,
    description: t.description,
    priority: t.priority,
    status: t.status,
    dueDate: t.dueDate,
    isActive: t.isActive,
    userId: t.userId,
    assignee: t.user
        ? { id: t.user.id, username: t.user.name, email: t.user.email }
        : null,
});

export class TaskController {
    // GET /api/tasks  (admin: all tasks, user: only their own)
    static async getAll(_req: Request, res: Response): Promise<void> {
        const admin = await isAdmin(res);
        const tasks = await repo().find({
            where: admin ? {} : { userId: getUserId(res) },
            relations: { user: true },
            order: { id: 'DESC' },
        });
        res.json({ success: true, data: tasks.map(toDto) });
    }

    // POST /api/tasks  (saved under the logged-in user)
    static async create(req: Request, res: Response): Promise<void> {
        const admin = await isAdmin(res);
        const { title, description, priority, dueDate, assigneeId } = req.body;
        const p = String(priority || 'medium').toLowerCase();

        const task = repo().create({
            title: String(title).trim(),
            description: description || null,
            priority: (PRIORITIES.includes(p) ? p : 'medium') as Task['priority'],
            dueDate: dueDate || null,
            userId: admin && assigneeId ? Number(assigneeId) : getUserId(res),
        });
        const saved = await repo().save(task);
        const full = await repo().findOneOrFail({
            where: { id: saved.id },
            relations: { user: true },
        });
        res.status(201).json({ success: true, data: toDto(full) });
    }

    // PUT /api/tasks/:id  (owner or admin)
    static async update(req: Request, res: Response): Promise<void> {
        const admin = await isAdmin(res);
        const task = await repo().findOne({
            where: { id: Number(req.params.id) },
            relations: { user: true },
        });
        if (!task) {
            res.status(404).json({ success: false, message: 'Task not found' });
            return;
        }
        if (!admin && task.userId !== getUserId(res)) {
            res.status(403).json({ success: false, message: 'Not your task' });
            return;
        }
        if (!admin && !task.isActive) {
            res.status(403).json({ success: false, message: 'This task is disabled' });
            return;
        }

        const { title, description, priority, dueDate, status } = req.body;
        if (title !== undefined) task.title = String(title).trim();
        if (description !== undefined) task.description = description || null;
        if (priority !== undefined && PRIORITIES.includes(String(priority).toLowerCase())) {
            task.priority = String(priority).toLowerCase() as Task['priority'];
        }
        if (dueDate !== undefined) task.dueDate = dueDate || null;
        if (status === 'pending' || status === 'done') task.status = status;

        await repo().save(task);
        res.json({ success: true, data: toDto(task) });
    }

    // PATCH /api/tasks/:id/disable  (admin only, toggles isActive)
    static async toggleActive(req: Request, res: Response): Promise<void> {
        const task = await repo().findOne({
            where: { id: Number(req.params.id) },
            relations: { user: true },
        });
        if (!task) {
            res.status(404).json({ success: false, message: 'Task not found' });
            return;
        }

        task.isActive = !task.isActive;
        await repo().save(task);
        res.json({ success: true, data: toDto(task) });
    }

    // DELETE /api/tasks/:id  (owner or admin)
    static async delete(req: Request, res: Response): Promise<void> {
        const admin = await isAdmin(res);
        const task = await repo().findOneBy({ id: Number(req.params.id) });
        if (!task) {
            res.status(404).json({ success: false, message: 'Task not found' });
            return;
        }
        if (!admin && task.userId !== getUserId(res)) {
            res.status(403).json({ success: false, message: 'Not your task' });
            return;
        }

        await repo().remove(task);
        res.json({ success: true, message: 'Task deleted' });
    }
}