const express = require('express');
const { z } = require('zod');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');

const router = express.Router();

const MAX_AVATAR_URL_LENGTH = 2048;
const MAX_AVATAR_DATA_URL_LENGTH = 350_000;
const SAFE_DATA_IMAGE_REGEX = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i;

const safeAvatarValue = z
  .string()
  .trim()
  .refine((val) => {
    if (val === '') return true;
    if (SAFE_DATA_IMAGE_REGEX.test(val)) {
      return val.length <= MAX_AVATAR_DATA_URL_LENGTH;
    }
    if (/^https?:\/\//i.test(val)) {
      try {
        new URL(val);
        return val.length <= MAX_AVATAR_URL_LENGTH;
      } catch {
        return false;
      }
    }
    return false;
  }, 'Avatar must be an http(s) URL or a valid JPG/PNG/WebP/GIF image under 250 KB.');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Please provide a valid email address'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password is too long'),
  role: z.enum(['guest', 'host']).optional().default('guest'),
  bio: z.string().trim().max(400).optional(),
  avatar: safeAvatarValue.optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80).optional(),
  bio: z.string().trim().max(400).optional(),
  avatar: safeAvatarValue.optional(),
});

router.post('/register', validateBody(registerSchema), authController.register);
router.post('/login', validateBody(loginSchema), authController.login);
router.get('/me', requireAuth, authController.getMe);
router.patch('/profile', requireAuth, validateBody(updateProfileSchema), authController.updateProfile);

module.exports = router;
