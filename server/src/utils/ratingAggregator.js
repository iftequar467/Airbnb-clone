const mongoose = require('mongoose');
const Review = require('../models/Review');
const Listing = require('../models/Listing');

const roundToTwo = (value) => Math.round((value || 0) * 100) / 100;

async function recalculateListingRatings(listingId) {
  const objectId = new mongoose.Types.ObjectId(listingId);

  const [stats] = await Review.aggregate([
    { $match: { listing: objectId } },
    {
      $group: {
        _id: '$listing',
        reviewCount: { $sum: 1 },
        averageRating: { $avg: '$rating' },
        cleanliness: { $avg: '$ratings.cleanliness' },
        accuracy: { $avg: '$ratings.accuracy' },
        communication: { $avg: '$ratings.communication' },
        location: { $avg: '$ratings.location' },
        value: { $avg: '$ratings.value' },
      },
    },
  ]);

  const update = stats
    ? {
        reviewCount: stats.reviewCount,
        averageRating: roundToTwo(stats.averageRating),
        ratingBreakdown: {
          cleanliness: roundToTwo(stats.cleanliness),
          accuracy: roundToTwo(stats.accuracy),
          communication: roundToTwo(stats.communication),
          location: roundToTwo(stats.location),
          value: roundToTwo(stats.value),
        },
      }
    : {
        reviewCount: 0,
        averageRating: 0,
        ratingBreakdown: {
          cleanliness: 0,
          accuracy: 0,
          communication: 0,
          location: 0,
          value: 0,
        },
      };

  await Listing.findByIdAndUpdate(objectId, { $set: update });
  return update;
}

module.exports = { recalculateListingRatings };
