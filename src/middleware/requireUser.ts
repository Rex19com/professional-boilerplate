import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';

export const requireUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const header = req.headers.authorization || '';
        const token = header.startsWith('Bearer ') ? header.slice(7) : '';

        const user = await AuthService.getUserFromToken(token);

        res.locals.currentUserId = user.id;
        res.locals.currentUserRole = user.role;
        next();
    } catch (error) {
        next(error);
    }
};