const mongoose = require('mongoose');

const revokedCertificateSchema = new mongoose.Schema({
  certificateSerial: { type: String, index: true, unique: true },
  revokedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reason: { type: String, default: 'User requested revocation' },
  revokedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('RevokedCertificate', revokedCertificateSchema);
