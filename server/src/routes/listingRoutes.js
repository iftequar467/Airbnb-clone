const express = require('express');
const { z } = require('zod');
const listingController = require('../controllers/listingController');
const reviewController = require('../controllers/reviewController');
const {
  LISTING_CATEGORIES,
  PROPERTY_TYPES,
} = require('../models/Listing');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validateBody, validateQuery, validateObjectId } = require('../middleware/validate');

const router = express.Router();

const MAX_IMAGE_URL_LENGTH = 2048;
const MAX_IMAGE_DATA_URL_LENGTH = 420_000;
const SAFE_DATA_IMAGE_REGEX = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/i;

const imageUrlSchema = z
  .string()
  .trim()
  .refine((val) => {
    if (SAFE_DATA_IMAGE_REGEX.test(val)) {
      return val.length <= MAX_IMAGE_DATA_URL_LENGTH;
    }
    if (/^https?:\/\//i.test(val)) {
      try {
        new URL(val);
        return val.length <= MAX_IMAGE_URL_LENGTH;
      } catch {
        return false;
      }
    }
    return false;
  }, 'Each image must be an http(s) URL or a valid JPG/PNG/WebP/GIF upload.');

const listingBodyBase = {
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(100),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(3000),
  category: z.enum(LISTING_CATEGORIES),
  propertyType: z.enum(PROPERTY_TYPES).optional().default('Entire home'),
  pricePerNight: z.coerce.number().min(1, 'Price must be at least 1').max(1000000),
  cleaningFee: z.coerce.number().min(0).max(100000).optional().default(0),
  maxGuests: z.coerce.number().int().min(1).max(32),
  bedrooms: z.coerce.number().int().min(0).max(50).optional().default(1),
  beds: z.coerce.number().int().min(1).max(50).optional().default(1),
  bathrooms: z.coerce.number().min(0.5).max(50).optional().default(1),
  address: z.string().trim().min(3, 'Address is required').max(200),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().max(100).optional().default(''),
  country: z.string().trim().min(2, 'Country is required').max(100),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  amenities: z.array(z.string().trim().min(1).max(60)).max(30).optional().default([]),
  houseRules: z.array(z.string().trim().min(1).max(120)).max(15).optional(),
  images: z.array(imageUrlSchema).min(1, 'Provide at least 1 image URL').max(10),
  isActive: z.boolean().optional(),
};

const createListingSchema = z.object(listingBodyBase);
const updateListingSchema = z
  .object(listingBodyBase)
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

const listQuerySchema = z.object({
  q: z.string().max(120).optional(),
  category: z.string().max(60).optional(),
  propertyType: z.string().max(60).optional(),
  city: z.string().max(100).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  guests: z.coerce.number().int().min(1).max(32).optional(),
  bedrooms: z.coerce.number().int().min(0).max(50).optional(),
  amenities: z.string().max(400).optional(),
  checkIn: z.string().max(30).optional(),
  checkOut: z.string().max(30).optional(),
  bounds: z.string().max(120).optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'rating_desc']).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

const createReviewSchema = z.object({
  bookingId: z.string().trim().min(1, 'bookingId is required'),
  rating: z.coerce.number().min(1).max(5),
  ratings: z
    .object({
      cleanliness: z.coerce.number().min(1).max(5),
      accuracy: z.coerce.number().min(1).max(5),
      communication: z.coerce.number().min(1).max(5),
      location: z.coerce.number().min(1).max(5),
      value: z.coerce.number().min(1).max(5),
    })
    .optional(),
  comment: z.string().trim().min(10, 'Comment must be at least 10 characters').max(1500),
});

router.get('/meta', listingController.getListingMeta);
router.get('/mine', requireAuth, requireRole('host'), listingController.getHostListings);
router.get('/', validateQuery(listQuerySchema), listingController.getListings);
router.get('/:id', validateObjectId('id'), listingController.getListingById);
router.get('/:id/availability', validateObjectId('id'), listingController.getListingAvailability);

router.get('/:id/reviews', validateObjectId('id'), reviewController.getListingReviews);
router.post(
  '/:id/reviews',
  requireAuth,
  validateObjectId('id'),
  validateBody(createReviewSchema),
  reviewController.createReview
);

router.post(
  '/',
  requireAuth,
  requireRole('host'),
  validateBody(createListingSchema),
  listingController.createListing
);
router.patch(
  '/:id',
  requireAuth,
  requireRole('host'),
  validateObjectId('id'),
  validateBody(updateListingSchema),
  listingController.updateListing
);
router.delete(
  '/:id',
  requireAuth,
  requireRole('host'),
  validateObjectId('id'),
  listingController.deleteListing
);

module.exports = router;
