const express = require('express');
const authenticateJWT = require('../middleware/authenticateJWT');
const { revokeMyCertificate, checkStatus } = require('../controllers/pkiController');

const router = express.Router();

router.post('/revoke', authenticateJWT, revokeMyCertificate);
router.get('/status/:serial', checkStatus);

module.exports = router;
