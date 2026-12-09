require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');
const { validationResult } = require('express-validator');
const {
    registerValidationRules,
    changePasswordValidationRules
} = require('../validators/authValidator');

const runValidators = async (rules, body) => {
    const req = { body };
    for (const rule of rules) {
        await rule.run(req);
    }
    return validationResult(req);
};

test('registerValidationRules rejects weak passwords', async () => {
    const result = await runValidators(registerValidationRules(), {
        username: 'hyperlane_user',
        email: 'user@hyperlane.vn',
        password: 'weak'
    });
    assert.equal(result.isEmpty(), false);
});

test('registerValidationRules accepts valid registration payload', async () => {
    const result = await runValidators(registerValidationRules(), {
        username: 'hyperlane_user',
        email: 'user@hyperlane.vn',
        password: 'Password123'
    });
    assert.equal(result.isEmpty(), true);
});

test('changePasswordValidationRules requires uppercase and digit in newPassword', async () => {
    const badResult = await runValidators(changePasswordValidationRules(), {
        currentPassword: 'OldPassword1',
        newPassword: 'alllowercase'
    });
    assert.equal(badResult.isEmpty(), false);

    const goodResult = await runValidators(changePasswordValidationRules(), {
        currentPassword: 'OldPassword1',
        newPassword: 'NewPassword2'
    });
    assert.equal(goodResult.isEmpty(), true);
});

test('server modules and controllers load cleanly without syntax or missing-module errors', () => {
    const productController = require('../controllers/productController');
    const reviewController = require('../controllers/reviewController');
    const wishlistController = require('../controllers/wishlistController');
    const stripeController = require('../controllers/stripeController');
    const chatController = require('../controllers/chatController');

    assert.equal(typeof productController.getAllProducts, 'function');
    assert.equal(typeof productController.uploadProductImage, 'function');
    assert.equal(typeof reviewController.getReviews, 'function');
    assert.equal(typeof reviewController.createReview, 'function');
    assert.equal(typeof wishlistController.getMyWishlist, 'function');
    assert.equal(typeof wishlistController.toggleWishlist, 'function');
    assert.equal(typeof stripeController.createCheckoutSession, 'function');
    assert.equal(typeof chatController.chatWithGemini, 'function');
});
