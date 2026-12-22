const express = require('express');
const router = express.Router();
const authenticateToken = require('../middlewares/authenticateToken');
const authorizeRole = require('../middlewares/authorizeRole');
const contactController = require('../controllers/contactController');

router.post('/', contactController.createContact);
router.get('/admin', authenticateToken, authorizeRole('admin'), contactController.listContacts);
router.patch('/admin/:id', authenticateToken, authorizeRole('admin'), contactController.updateContactStatus);
router.delete('/admin/:id', authenticateToken, authorizeRole('admin'), contactController.deleteContact);

module.exports = router;
