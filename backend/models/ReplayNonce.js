const mongoose = require('mongoose');

const replayNonceSchema = new mongoose.Schema({
  nonceHash: { type: String, index: true, unique: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 }, // auto-delete after 1 hour
});

module.exports = mongoose.model('ReplayNonce', replayNonceSchema);
