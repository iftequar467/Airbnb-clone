const Listing = require('../models/Listing');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const { parseCalendarDate, formatDateISO } = require('../utils/dates');

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { pricePerNight: 1, createdAt: -1 },
  price_desc: { pricePerNight: -1, createdAt: -1 },
  rating_desc: { averageRating: -1, reviewCount: -1, createdAt: -1 },
};

const getListings = asyncHandler(async (req, res) => {
  const {
    q,
    category,
    propertyType,
    city,
    minPrice,
    maxPrice,
    guests,
    bedrooms,
    amenities,
    checkIn,
    checkOut,
    bounds,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isActive: true };

  if (q && q.trim()) {
    const safePattern = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [
      { title: safePattern },
      { city: safePattern },
      { state: safePattern },
      { country: safePattern },
      { description: safePattern },
      { category: safePattern },
    ];
  }

  if (category && category !== 'All') {
    filter.category = category;
  }

  if (propertyType && propertyType !== 'All') {
    filter.propertyType = propertyType;
  }

  if (city && city.trim()) {
    filter.city = new RegExp(escapeRegex(city.trim()), 'i');
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.pricePerNight = {};
    if (minPrice !== undefined) filter.pricePerNight.$gte = Number(minPrice);
    if (maxPrice !== undefined) filter.pricePerNight.$lte = Number(maxPrice);
  }

  if (guests !== undefined) {
    filter.maxGuests = { $gte: Number(guests) };
  }

  if (bedrooms !== undefined) {
    filter.bedrooms = { $gte: Number(bedrooms) };
  }

  if (amenities && amenities.trim()) {
    const requestedAmenities = amenities
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    if (requestedAmenities.length > 0) {
      filter.amenities = { $all: requestedAmenities };
    }
  }

  if (bounds && bounds.trim()) {
    const parts = bounds.split(',').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) {
      throw new ApiError(400, 'bounds must contain 4 valid numbers: swLat,swLng,neLat,neLng');
    }
    const [swLat, swLng, neLat, neLng] = parts;
    filter.lat = { $gte: Math.min(swLat, neLat), $lte: Math.max(swLat, neLat) };
    filter.lng = { $gte: Math.min(swLng, neLng), $lte: Math.max(swLng, neLng) };
  }

  if (checkIn || checkOut) {
    const parsedCheckIn = parseCalendarDate(checkIn);
    const parsedCheckOut = parseCalendarDate(checkOut);
    if (!parsedCheckIn || !parsedCheckOut || parsedCheckOut <= parsedCheckIn) {
      throw new ApiError(400, 'Provide valid checkIn and checkOut dates (checkOut must be after checkIn).');
    }

    const overlappingListingIds = await Booking.distinct('listing', {
      status: { $in: ['pending', 'confirmed'] },
      checkIn: { $lt: parsedCheckOut },
      checkOut: { $gt: parsedCheckIn },
    });

    if (overlappingListingIds.length > 0) {
      filter._id = { $nin: overlappingListingIds };
    }
  }

  const pageNumber = Math.max(1, Number(page) || 1);
  const limitNumber = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNumber - 1) * limitNumber;
  const sortCriteria = SORT_MAP[sort] || SORT_MAP.newest;

  const listProjection =
    'title category propertyType pricePerNight cleaningFee maxGuests bedrooms beds bathrooms city state country lat lng images averageRating reviewCount host createdAt';

  const listings = await Listing.find(filter)
    .select(listProjection)
    .populate('host', 'name avatar')
    .sort(sortCriteria)
    .skip(skip)
    .limit(limitNumber)
    .lean();

  // Avoid an extra Atlas round trip when the first page already holds all matching results
  const total =
    pageNumber === 1 && listings.length < limitNumber
      ? listings.length
      : await Listing.countDocuments(filter);

  res.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.status(200).json({
    success: true,
    data: listings,
    meta: {
      page: pageNumber,
      limit: limitNumber,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNumber)),
    },
  });
});

const getListingMeta = (_req, res) => {
  res.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).json({
    success: true,
    data: {
      categories: Listing.LISTING_CATEGORIES,
      propertyTypes: Listing.PROPERTY_TYPES,
      amenities: Listing.ALLOWED_AMENITIES,
    },
  });
};

const getHostListings = asyncHandler(async (req, res) => {
  const listings = await Listing.find({ host: req.user._id }).sort({ createdAt: -1 }).lean();
  const listingIds = listings.map((item) => item._id);

  const stats = await Booking.aggregate([
    { $match: { listing: { $in: listingIds } } },
    {
      $group: {
        _id: '$listing',
        totalBookings: { $sum: 1 },
        activeBookings: {
          $sum: { $cond: [{ $in: ['$status', ['pending', 'confirmed']] }, 1, 0] },
        },
        completedBookings: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
        },
        revenue: {
          $sum: {
            $cond: [{ $in: ['$status', ['confirmed', 'completed']] }, '$totalPrice', 0],
          },
        },
      },
    },
  ]);

  const statsByListing = new Map(stats.map((row) => [row._id.toString(), row]));

  const enriched = listings.map((listing) => {
    const row = statsByListing.get(listing._id.toString());
    return {
      ...listing,
      metrics: {
        totalBookings: row ? row.totalBookings : 0,
        activeBookings: row ? row.activeBookings : 0,
        completedBookings: row ? row.completedBookings : 0,
        revenue: row ? row.revenue : 0,
      },
    };
  });

  res.status(200).json({
    success: true,
    data: enriched,
  });
});

const getListingById = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id)
    .populate('host', 'name avatar bio createdAt')
    .lean();

  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }

  res.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.status(200).json({
    success: true,
    data: listing,
  });
});

const getListingAvailability = asyncHandler(async (req, res) => {
  const activeBookings = await Booking.find({
    listing: req.params.id,
    status: { $in: ['pending', 'confirmed'] },
  })
    .select('checkIn checkOut')
    .sort({ checkIn: 1 })
    .lean();

  if (activeBookings.length === 0) {
    const exists = await Listing.exists({ _id: req.params.id });
    if (!exists) {
      throw new ApiError(404, 'Listing not found.');
    }
  }

  const bookedRanges = activeBookings.map((booking) => ({
    checkIn: formatDateISO(booking.checkIn),
    checkOut: formatDateISO(booking.checkOut),
  }));

  res.set('Cache-Control', 'private, no-store');
  res.status(200).json({
    success: true,
    data: {
      listingId: req.params.id,
      bookedRanges,
    },
  });
});

const createListing = asyncHandler(async (req, res) => {
  const listing = await Listing.create({
    ...req.body,
    host: req.user._id,
  });

  await listing.populate('host', 'name avatar bio createdAt');

  res.status(201).json({
    success: true,
    data: listing,
  });
});

const updateListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }

  if (listing.host.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only edit listings that you own.');
  }

  const updatableFields = [
    'title',
    'description',
    'category',
    'propertyType',
    'pricePerNight',
    'cleaningFee',
    'maxGuests',
    'bedrooms',
    'beds',
    'bathrooms',
    'address',
    'city',
    'state',
    'country',
    'lat',
    'lng',
    'amenities',
    'houseRules',
    'images',
    'isActive',
  ];

  for (const field of updatableFields) {
    if (req.body[field] !== undefined) {
      listing[field] = req.body[field];
    }
  }

  await listing.save();
  await listing.populate('host', 'name avatar bio createdAt');

  res.status(200).json({
    success: true,
    data: listing,
  });
});

const deleteListing = asyncHandler(async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }

  if (listing.host.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only delete listings that you own.');
  }

  const activeBookingCount = await Booking.countDocuments({
    listing: listing._id,
    status: { $in: ['pending', 'confirmed'] },
  });

  if (activeBookingCount > 0) {
    throw new ApiError(
      409,
      'Cannot delete a listing with active bookings. Cancel or complete those bookings first.'
    );
  }

  await Promise.all([
    Review.deleteMany({ listing: listing._id }),
    Booking.deleteMany({ listing: listing._id }),
    Listing.findByIdAndDelete(listing._id),
  ]);

  res.status(200).json({
    success: true,
    data: { deleted: true, id: listing._id },
  });
});

module.exports = {
  getListings,
  getListingMeta,
  getHostListings,
  getListingById,
  getListingAvailability,
  createListing,
  updateListing,
  deleteListing,
};
