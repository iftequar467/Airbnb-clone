const express = require('express');
const { z } = require('zod');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const router = express.Router();

const safeHttpUrl = z
  .string()
  .trim()
  .url('Avatar must be a valid URL')
  .refine((url) => /^https?:\/\//i.test(url), 'Avatar URL must use http or https')
  .or(z.literal(''));

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please provide a valid email address'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password is too long'),
  role: z.enum(['guest', 'host']).optional().default('guest'),
  bio: z.string().trim().max(400).optional(),
  avatar: safeHttpUrl.optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
  bio: z.string().trim().max(400).optional(),
  avatar: safeHttpUrl.optional(),
});

router.post('/register', validateBody(registerSchema), authController.register);
router.post('/login', validateBody(loginSchema), authController.login);
router.get('/me', requireAuth, authController.getMe);
router.patch('/profile', requireAuth, validateBody(updateProfileSchema), authController.updateProfile);

module.exports = router;
