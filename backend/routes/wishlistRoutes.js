const express = require('express');
const router = express.Router();
const authenticateToken = require('../middlewares/authenticateToken');
const wishlistController = require('../controllers/wishlistController');

router.get('/', authenticateToken, wishlistController.getMyWishlist);
router.post('/toggle', authenticateToken, wishlistController.toggleWishlist);

module.exports = router;
