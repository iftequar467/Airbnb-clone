const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Listing = require('../models/Listing');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { parseCalendarDate, todayUtcMidnight, calculateNights } = require('../utils/dates');

const SERVICE_FEE_RATE = 0.12;
const MAX_STAY_NIGHTS = 90;

// In-process per-listing serialization queue used as a fallback on standalone MongoDB without replica sets.
const listingLocks = new Map();

async function withListingLock(listingId, fn) {
  const key = listingId.toString();
  const previous = listingLocks.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => {
    release = resolve;
  });
  listingLocks.set(key, previous.then(() => current));

  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (listingLocks.get(key) === current) {
      listingLocks.delete(key);
    }
  }
}

function isTransactionUnsupportedError(err) {
  const msg = String(err && err.message ? err.message : '');
  return (
    err?.code === 20 ||
    msg.includes('Transaction numbers are only allowed') ||
    msg.includes('does not support retryable writes') ||
    msg.includes('replica set')
  );
}

async function createBookingCore({ listingId, userId, checkIn, checkOut, guests, specialRequests, session }) {
  const listingQuery = Listing.findById(listingId);
  if (session) listingQuery.session(session);
  const listing = await listingQuery;

  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }

  if (!listing.isActive) {
    throw new ApiError(400, 'This listing is currently unavailable for booking.');
  }

  if (listing.host.toString() === userId.toString()) {
    throw new ApiError(403, 'Hosts cannot book their own listings.');
  }

  if (guests > listing.maxGuests) {
    throw new ApiError(400, `This listing accommodates at most ${listing.maxGuests} guest(s).`);
  }

  // Acquire a write lock on the parent listing inside replica-set transactions so concurrent bookings serialize cleanly.
  if (session) {
    await Listing.updateOne({ _id: listing._id }, { $currentDate: { updatedAt: true } }, { session });
  }

  const conflictQuery = Booking.findOne({
    listing: listing._id,
    status: { $in: ['pending', 'confirmed'] },
    checkIn: { $lt: checkOut },
    checkOut: { $gt: checkIn },
  });
  if (session) conflictQuery.session(session);
  const conflicting = await conflictQuery;

  if (conflicting) {
    throw new ApiError(
      409,
      'Selected dates overlap with an existing reservation. Please choose different dates.'
    );
  }

  const nights = calculateNights(checkIn, checkOut);
  const nightlyTotal = Math.round(nights * listing.pricePerNight * 100) / 100;
  const cleaningFee = Math.round((listing.cleaningFee || 0) * 100) / 100;
  const serviceFee = Math.round(nightlyTotal * SERVICE_FEE_RATE * 100) / 100;
  const totalPrice = Math.round((nightlyTotal + cleaningFee + serviceFee) * 100) / 100;

  const doc = {
    listing: listing._id,
    guest: userId,
    host: listing.host,
    checkIn,
    checkOut,
    guests,
    nights,
    pricePerNight: listing.pricePerNight,
    nightlyTotal,
    cleaningFee,
    serviceFee,
    totalPrice,
    status: 'confirmed',
    specialRequests: specialRequests || '',
  };

  const [created] = session
    ? await Booking.create([doc], { session })
    : [await Booking.create(doc)];

  return created;
}

const createBooking = asyncHandler(async (req, res) => {
  const { listingId, checkIn: rawCheckIn, checkOut: rawCheckOut, guests, specialRequests } = req.body;

  if (!mongoose.Types.ObjectId.isValid(listingId)) {
    throw new ApiError(400, 'Invalid listingId format.');
  }

  const checkIn = parseCalendarDate(rawCheckIn);
  const checkOut = parseCalendarDate(rawCheckOut);
  if (!checkIn || !checkOut) {
    throw new ApiError(400, 'checkIn and checkOut must be valid dates in YYYY-MM-DD format.');
  }

  const today = todayUtcMidnight();
  if (checkIn < today) {
    throw new ApiError(400, 'Check-in date cannot be in the past.');
  }

  const nights = calculateNights(checkIn, checkOut);
  if (nights < 1) {
    throw new ApiError(400, 'Check-out date must be at least 1 night after check-in.');
  }
  if (nights > MAX_STAY_NIGHTS) {
    throw new ApiError(400, `Stays cannot exceed ${MAX_STAY_NIGHTS} nights.`);
  }

  let createdBooking;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      createdBooking = await createBookingCore({
        listingId,
        userId: req.user._id,
        checkIn,
        checkOut,
        guests,
        specialRequests,
        session,
      });
    });
  } catch (err) {
    if (isTransactionUnsupportedError(err)) {
      createdBooking = await withListingLock(listingId, () =>
        createBookingCore({
          listingId,
          userId: req.user._id,
          checkIn,
          checkOut,
          guests,
          specialRequests,
          session: null,
        })
      );
    } else {
      throw err;
    }
  } finally {
    await session.endSession();
  }

  await createdBooking.populate([
    { path: 'listing', select: 'title city country images pricePerNight address' },
    { path: 'host', select: 'name avatar email' },
  ]);

  res.status(201).json({
    success: true,
    data: createdBooking,
  });
});

const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ guest: req.user._id })
    .populate('listing', 'title city country images pricePerNight category averageRating')
    .populate('host', 'name avatar')
    .sort({ createdAt: -1 })
    .lean();

  const bookingIds = bookings.map((b) => b._id);
  const reviews = await Review.find({ booking: { $in: bookingIds } })
    .select('booking rating comment')
    .lean();
  const reviewMap = new Map(reviews.map((r) => [r.booking.toString(), r]));

  const today = todayUtcMidnight();
  const enriched = bookings.map((booking) => {
    const existingReview = reviewMap.get(booking._id.toString()) || null;
    const isPastStay = new Date(booking.checkOut) <= today;
    const canReview =
      !existingReview &&
      (booking.status === 'completed' || (booking.status === 'confirmed' && isPastStay));

    return {
      ...booking,
      review: existingReview,
      canReview,
    };
  });

  res.status(200).json({
    success: true,
    data: enriched,
  });
});

const getHostBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ host: req.user._id })
    .populate('listing', 'title city country images pricePerNight')
    .populate('guest', 'name email avatar')
    .sort({ createdAt: -1 })
    .lean();

  const summary = bookings.reduce(
    (acc, booking) => {
      acc.totalBookings += 1;
      if (booking.status === 'confirmed' || booking.status === 'pending') {
        acc.activeBookings += 1;
        acc.totalRevenue += booking.totalPrice;
      } else if (booking.status === 'completed') {
        acc.completedBookings += 1;
        acc.totalRevenue += booking.totalPrice;
      } else if (booking.status === 'cancelled') {
        acc.cancelledBookings += 1;
      }
      return acc;
    },
    {
      totalBookings: 0,
      activeBookings: 0,
      completedBookings: 0,
      cancelledBookings: 0,
      totalRevenue: 0,
    }
  );
  summary.totalRevenue = Math.round(summary.totalRevenue * 100) / 100;

  res.status(200).json({
    success: true,
    data: bookings,
    meta: { summary },
  });
});

const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('listing', 'title city country images pricePerNight address lat lng')
    .populate('guest', 'name email avatar')
    .populate('host', 'name email avatar')
    .lean();

  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const userId = req.user._id.toString();
  const isGuest = booking.guest._id.toString() === userId;
  const isHost = booking.host._id.toString() === userId;
  if (!isGuest && !isHost) {
    throw new ApiError(403, 'You do not have permission to view this booking.');
  }

  res.status(200).json({
    success: true,
    data: booking,
  });
});

const ALLOWED_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status: nextStatus } = req.body;
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    throw new ApiError(404, 'Booking not found.');
  }

  const userId = req.user._id.toString();
  const isGuest = booking.guest.toString() === userId;
  const isHost = booking.host.toString() === userId;

  if (!isGuest && !isHost) {
    throw new ApiError(403, 'You do not have permission to update this booking.');
  }

  if (isGuest && !isHost && nextStatus !== 'cancelled') {
    throw new ApiError(403, 'Guests can only cancel their own bookings.');
  }

  const allowedNext = ALLOWED_TRANSITIONS[booking.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Cannot transition booking from "${booking.status}" to "${nextStatus}".`
    );
  }

  booking.status = nextStatus;
  await booking.save();

  await booking.populate([
    { path: 'listing', select: 'title city country images pricePerNight' },
    { path: 'guest', select: 'name email avatar' },
    { path: 'host', select: 'name email avatar' },
  ]);

  res.status(200).json({
    success: true,
    data: booking,
  });
});

module.exports = {
  createBooking,
  getMyBookings,
  getHostBookings,
  getBookingById,
  updateBookingStatus,
};
