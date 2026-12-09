import { Router } from 'express';
import { TaskController } from '../controllers/taskController';
import { validate } from '../middleware/validate';
import { requireUser } from '../middleware/requireUser';
import { createTaskSchema, updateTaskSchema } from '../dto/task.dto';
import { idParamSchema } from '../dto/user.dto';
import { asyncHandler } from '../utils/asyncHandler';

export const taskRoutes = Router();

taskRoutes.get('/', requireUser, asyncHandler(TaskController.getAll));

taskRoutes.post(
    '/',
    requireUser,
    validate(createTaskSchema),
    asyncHandler(TaskController.create)
);

taskRoutes.put(
    '/:id',
    requireUser,
    validate(idParamSchema, 'params'),
    validate(updateTaskSchema),
    asyncHandler(TaskController.update)
);

taskRoutes.delete(
    '/:id',
    requireUser,
    validate(idParamSchema, 'params'),
    asyncHandler(TaskController.delete)
);