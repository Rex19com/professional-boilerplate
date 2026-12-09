import Joi from 'joi';

export const createTaskSchema = Joi.object({
    title: Joi.string().min(1).max(150).required().messages({
        'any.required': 'Title is required',
        'string.empty': 'Title cannot be empty',
        'string.max': 'Title must not exceed 150 characters',
    }),
    description: Joi.string().allow('', null).optional(),
    priority: Joi.string().valid('low', 'medium', 'high').default('medium'),
});

export const updateTaskSchema = Joi.object({
    title: Joi.string().min(1).max(150),
    description: Joi.string().allow('', null),
    priority: Joi.string().valid('low', 'medium', 'high'),
    status: Joi.string().valid('pending', 'done'),
    isActive: Joi.boolean(),
}).min(1);