const express = require('express');
const multer = require('multer');
const { uploadSigned, verifyDocument, getUserDocuments } = require('../controllers/documentController');
const authenticateJWT = require('../middleware/authenticateJWT');

const router = express.Router();

// Multer storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});

const upload = multer({ storage });

// ✅ Accept any fields from frontend form
router.post('/upload-signed', authenticateJWT, upload.single('file'), uploadSigned);
router.post('/verify', upload.any(), verifyDocument); // <-- changed here
router.get('/user-documents', authenticateJWT, getUserDocuments);

module.exports = router;
