import { Router, RequestHandler } from 'express';
import { UserController } from '../controllers/userController';
import { validate } from '../middleware/validate';
import { authMiddleware } from '../middleware/auth';
import { requireAdmin } from '../middleware/requireAdmin';
import {
    createUserSchema,
    updateUserSchema,
    idParamSchema,
    paginationQuerySchema,
} from '../dto/user.dto';
import { asyncHandler } from '../utils/asyncHandler';

export const userRoutes = Router();

const checkHandlers = (routeLabel: string, ...handlers: unknown[]): RequestHandler[] => {
    handlers.forEach((fn, idx) => {
        if (typeof fn !== 'function') {
            console.error(`❌ BAD HANDLER in userRoutes [${routeLabel}] at index ${idx}:`, typeof fn, fn);
        }
    });
    return handlers as RequestHandler[];
};

// Admin only: list all users
userRoutes.get(
    '/',
    ...checkHandlers(
        'GET /',
        authMiddleware,
        requireAdmin,
        validate(paginationQuerySchema, 'query'),
        asyncHandler(UserController.getAll)
    )
);

userRoutes.get(
    '/:id',
    ...checkHandlers(
        'GET /:id',
        authMiddleware,
        validate(idParamSchema, 'params'),
        asyncHandler(UserController.getById)
    )
);

// Public route (create / register user)
userRoutes.post(
    '/',
    ...checkHandlers(
        'POST /',
        validate(createUserSchema),
        asyncHandler(UserController.create)
    )
);

// Admin only: update user (role, active/disabled, name...)
userRoutes.put(
    '/:id',
    ...checkHandlers(
        'PUT /:id',
        authMiddleware,
        requireAdmin,
        validate(idParamSchema, 'params'),
        validate(updateUserSchema),
        asyncHandler(UserController.update)
    )
);

// Admin only: delete user
userRoutes.delete(
    '/:id',
    ...checkHandlers(
        'DELETE /:id',
        authMiddleware,
        requireAdmin,
        validate(idParamSchema, 'params'),
        asyncHandler(UserController.delete)
    )
);