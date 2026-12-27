const mongoose = require('mongoose');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Listing = require('../models/Listing');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { recalculateListingRatings } = require('../utils/ratingAggregator');
const { todayUtcMidnight } = require('../utils/dates');

const getListingReviews = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id)
    .select('averageRating reviewCount ratingBreakdown')
    .lean();

  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const [reviews, total] = await Promise.all([
    Review.find({ listing: req.params.id })
      .populate('guest', 'name avatar createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments({ listing: req.params.id }),
  ]);

  res.set('Cache-Control', 'public, s-maxage=45, stale-while-revalidate=180');
  res.status(200).json({
    success: true,
    data: {
      reviews,
      summary: {
        averageRating: listing.averageRating,
        reviewCount: listing.reviewCount,
        ratingBreakdown: listing.ratingBreakdown,
      },
    },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

const createReview = asyncHandler(async (req, res) => {
  const listingId = req.params.id;
  const { bookingId, rating, ratings, comment } = req.body;

  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new ApiError(400, 'Invalid bookingId format.');
  }

  const listing = await Listing.findById(listingId).select('_id').lean();
  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  if (booking.guest.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only review your own stays.');
  }

  if (booking.listing.toString() !== listingId) {
    throw new ApiError(400, 'This booking does not belong to the specified listing.');
  }

  const isCompletedStay =
    booking.status === 'completed' ||
    (booking.status === 'confirmed' && booking.checkOut <= todayUtcMidnight());

  if (!isCompletedStay) {
    throw new ApiError(400, 'You can only review a stay after it has been completed.');
  }

  const existing = await Review.findOne({ booking: booking._id });
  if (existing) {
    throw new ApiError(409, 'You have already submitted a review for this stay.');
  }

  const resolvedRatings = ratings || {
    cleanliness: rating,
    accuracy: rating,
    communication: rating,
    location: rating,
    value: rating,
  };

  const review = await Review.create({
    listing: listing._id,
    booking: booking._id,
    guest: req.user._id,
    rating,
    ratings: resolvedRatings,
    comment,
  });

  const summary = await recalculateListingRatings(listing._id);
  await review.populate('guest', 'name avatar createdAt');

  res.status(201).json({
    success: true,
    data: {
      review,
      summary,
    },
  });
});

const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  if (review.guest.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only edit your own reviews.');
  }

  if (req.body.rating !== undefined) review.rating = req.body.rating;
  if (req.body.ratings !== undefined) review.ratings = req.body.ratings;
  if (req.body.comment !== undefined) review.comment = req.body.comment;

  await review.save();
  const summary = await recalculateListingRatings(review.listing);
  await review.populate('guest', 'name avatar createdAt');

  res.status(200).json({
    success: true,
    data: {
      review,
      summary,
    },
  });
});

const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  if (review.guest.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only delete your own reviews.');
  }

  const listingId = review.listing;
  await Review.findByIdAndDelete(review._id);
  const summary = await recalculateListingRatings(listingId);

  res.status(200).json({
    success: true,
    data: {
      deleted: true,
      id: review._id,
      summary,
    },
  });
});

module.exports = {
  getListingReviews,
  createReview,
  updateReview,
  deleteReview,
};
