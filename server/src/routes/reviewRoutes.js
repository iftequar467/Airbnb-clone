const express = require('express');
const { z } = require('zod');
const reviewController = require('../controllers/reviewController');
const { requireAuth } = require('../middleware/auth');
const { validateBody, validateObjectId } = require('../middleware/validate');

const router = express.Router();

const updateReviewSchema = z
  .object({
    rating: z.coerce.number().min(1).max(5).optional(),
    ratings: z
      .object({
        cleanliness: z.coerce.number().min(1).max(5),
        accuracy: z.coerce.number().min(1).max(5),
        communication: z.coerce.number().min(1).max(5),
        location: z.coerce.number().min(1).max(5),
        value: z.coerce.number().min(1).max(5),
      })
      .optional(),
    comment: z.string().trim().min(10, 'Comment must be at least 10 characters').max(1500).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

router.use(requireAuth);

router.patch(
  '/:id',
  validateObjectId('id'),
  validateBody(updateReviewSchema),
  reviewController.updateReview
);
router.delete('/:id', validateObjectId('id'), reviewController.deleteReview);

module.exports = router;
