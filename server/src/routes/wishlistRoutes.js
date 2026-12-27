const express = require('express');
const wishlistController = require('../controllers/wishlistController');
const { requireAuth } = require('../middleware/auth');
const { validateObjectId } = require('../middleware/validate');

const router = express.Router();

router.use(requireAuth);

router.get('/', wishlistController.getWishlist);
router.post('/:listingId', validateObjectId('listingId'), wishlistController.toggleWishlist);
router.delete('/:listingId', validateObjectId('listingId'), wishlistController.removeFromWishlist);

module.exports = router;
