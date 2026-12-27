const User = require('../models/User');
const Listing = require('../models/Listing');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate({
      path: 'wishlist',
      match: { isActive: true },
      populate: { path: 'host', select: 'name avatar' },
    })
    .lean();

  res.status(200).json({
    success: true,
    data: user?.wishlist || [],
  });
});

const toggleWishlist = asyncHandler(async (req, res) => {
  const { listingId } = req.params;
  const listing = await Listing.findById(listingId).select('_id').lean();
  if (!listing) {
    throw new ApiError(404, 'Listing not found.');
  }

  const user = await User.findById(req.user._id);
  const exists = user.wishlist.some((id) => id.toString() === listingId);

  if (exists) {
    user.wishlist = user.wishlist.filter((id) => id.toString() !== listingId);
  } else {
    user.wishlist.push(listing._id);
  }

  await user.save();

  res.status(200).json({
    success: true,
    data: {
      listingId,
      saved: !exists,
      wishlist: user.wishlist,
    },
  });
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  const { listingId } = req.params;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $pull: { wishlist: listingId } },
    { new: true }
  );

  res.status(200).json({
    success: true,
    data: {
      listingId,
      saved: false,
      wishlist: user.wishlist,
    },
  });
});

module.exports = { getWishlist, toggleWishlist, removeFromWishlist };
