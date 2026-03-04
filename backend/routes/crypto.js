const express = require('express');
const multer = require('multer');
const authenticateJWT = require('../middleware/authenticateJWT');
const { signFile, encryptFile, decryptFile } = require('../controllers/cryptoController');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname),
});
const upload = multer({ storage });

// Sign an uploaded file (uses PKCS#12 keystore)
router.post('/sign', authenticateJWT, upload.single('file'), signFile);

// Encrypt a file to a recipient certificate (public)
router.post('/encrypt', upload.single('file'), encryptFile);

// Decrypt an encrypted bundle (requires auth + keystore password)
router.post('/decrypt', authenticateJWT, decryptFile);

module.exports = router;
