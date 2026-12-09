import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/authService';

export const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const header = req.headers.authorization || '';
        const token = header.startsWith('Bearer ') ? header.slice(7) : '';

        const user = await AuthService.getUserFromToken(token);

        if (user.role !== 'admin') {
            res.status(403).json({
                success: false,
                error: { code: 'FORBIDDEN', message: 'Admin access required' },
            });
            return;
        }

        res.locals.currentUserId = user.id;
        next();
    } catch (error) {
        next(error);
    }
};