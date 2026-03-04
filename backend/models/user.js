const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,              // hashed password
    publicKey: String,             // PEM public key
    certificate: String,           // PEM certificate
    certificateSerial: String,     // helps with revocation checks
    keystoreP12: String,           // base64 PKCS#12 (password-protected)
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);
