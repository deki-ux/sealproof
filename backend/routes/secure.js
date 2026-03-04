const express = require('express');
const authenticateJWT = require('../middleware/authenticateJWT');
const { sendSecureMessage, verifyAndDecrypt } = require('../controllers/secureController');

const router = express.Router();

router.post('/send', authenticateJWT, sendSecureMessage);
router.post('/verify-decrypt', authenticateJWT, verifyAndDecrypt);

module.exports = router;
