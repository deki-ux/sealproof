const User = require('../models/user');
const RevokedCertificate = require('../models/RevokedCertificate');

// Revoke the currently logged-in user's certificate
exports.revokeMyCertificate = async (req, res) => {
  try {
    const userId = req.user?.id;
    const reason = req.body?.reason || 'User requested revocation';
    if (!userId) return res.status(401).json({ msg: 'Unauthorized' });

    const user = await User.findById(userId);
    if (!user?.certificateSerial) {
      return res.status(400).json({ msg: 'No certificate serial found for user' });
    }

    const existing = await RevokedCertificate.findOne({ certificateSerial: user.certificateSerial });
    if (existing) {
      return res.json({ msg: 'Certificate already revoked', revokedAt: existing.revokedAt, reason: existing.reason });
    }

    const rec = await RevokedCertificate.create({
      certificateSerial: user.certificateSerial,
      revokedBy: user._id,
      reason,
    });

    return res.json({ msg: 'Certificate revoked successfully', revokedAt: rec.revokedAt, serial: rec.certificateSerial });
  } catch (err) {
    console.error('[revokeMyCertificate] error:', err);
    return res.status(500).json({ msg: 'Error revoking certificate' });
  }
};

// Public status check for a certificate serial
exports.checkStatus = async (req, res) => {
  try {
    const serial = req.params.serial;
    if (!serial) return res.status(400).json({ msg: 'Missing serial' });
    const revoked = await RevokedCertificate.findOne({ certificateSerial: serial });
    return res.json({
      serial,
      revoked: !!revoked,
      revokedAt: revoked?.revokedAt || null,
      reason: revoked?.reason || null,
    });
  } catch (err) {
    console.error('[checkStatus] error:', err);
    return res.status(500).json({ msg: 'Error checking status' });
  }
};
