const express = require('express');
const { z } = require('zod');
const bookingController = require('../controllers/bookingController');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validateBody, validateObjectId } = require('../middleware/validate');

const router = express.Router();

const createBookingSchema = z.object({
  listingId: z.string().trim().min(1, 'listingId is required'),
  checkIn: z.string().trim().min(10, 'checkIn date is required'),
  checkOut: z.string().trim().min(10, 'checkOut date is required'),
  guests: z.coerce.number().int().min(1, 'At least 1 guest is required').max(32),
  specialRequests: z.string().trim().max(500).optional().default(''),
});

const updateStatusSchema = z.object({
  status: z.enum(['confirmed', 'completed', 'cancelled']),
});

router.use(requireAuth);

router.post('/', validateBody(createBookingSchema), bookingController.createBooking);
router.get('/mine', bookingController.getMyBookings);
router.get('/host', requireRole('host'), bookingController.getHostBookings);
router.get('/:id', validateObjectId('id'), bookingController.getBookingById);
router.patch(
  '/:id/status',
  validateObjectId('id'),
  validateBody(updateStatusSchema),
  bookingController.updateBookingStatus
);

module.exports = router;
