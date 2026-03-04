const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema({
  filename: String,
  uploadedBy: String, // or ObjectId if you track users
  signature: String,  // base64 signature
  certificate: String, // PEM
  signedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Document", documentSchema);
