import { In } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { Task } from '../entities/Task';
import { User } from '../entities/User';
import { NotFoundError } from '../utils/errors';

export class TaskService {
    private static repo() {
        return AppDataSource.getRepository(Task);
    }

    static async findAll(userId: number, role: string) {
        const tasks = await this.repo().find({
            where: role === 'admin' ? {} : { userId },
            order: { createdAt: 'DESC' },
        });

        const ids = [...new Set(tasks.map((t) => t.userId))];
        const users = ids.length
            ? await AppDataSource.getRepository(User).find({
                  where: { id: In(ids) },
                  select: { id: true, name: true },
              })
            : [];
        const names = new Map(users.map((u) => [u.id, u.name]));

        return tasks.map((t) => ({ ...t, userName: names.get(t.userId) ?? 'Unknown' }));
    }

    static async create(
        userId: number,
        data: { title: string; description?: string | null; priority?: 'low' | 'medium' | 'high' }
    ) {
        const task = this.repo().create({ ...data, userId });
        return this.repo().save(task);
    }

    private static async findAllowed(id: number, userId: number, role: string) {
        const task = await this.repo().findOne({ where: { id } });
        if (!task || (role !== 'admin' && task.userId !== userId)) {
            throw new NotFoundError(`Task with id ${id} not found`);
        }
        return task;
    }

    static async update(id: number, userId: number, role: string, data: Partial<Task>) {
        const task = await this.findAllowed(id, userId, role);
        Object.assign(task, data);
        return this.repo().save(task);
    }

    static async delete(id: number, userId: number, role: string) {
        const task = await this.findAllowed(id, userId, role);
        await this.repo().remove(task);
    }
}