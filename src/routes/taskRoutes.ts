import { Router } from 'express';
import { TaskController } from '../controllers/taskController';
import { validate } from '../middleware/validate';
import { requireUser } from '../middleware/requireUser';
import { requireAdmin } from '../middleware/requireAdmin';
import { createTaskSchema, updateTaskSchema } from '../dto/task.dto';
import { idParamSchema } from '../dto/user.dto';
import { asyncHandler } from '../utils/asyncHandler';

export const taskRoutes = Router();

// Admin: all tasks. User: only their own (decided inside the controller)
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

// NEW: admin-only Enable / Disable toggle
taskRoutes.patch(
    '/:id/disable',
    requireUser,
    requireAdmin,
    validate(idParamSchema, 'params'),
    asyncHandler(TaskController.toggleActive)
);

taskRoutes.delete(
    '/:id',
    requireUser,
    validate(idParamSchema, 'params'),
    asyncHandler(TaskController.delete)
);