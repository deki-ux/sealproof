const crypto = require('crypto');
const forge = require('node-forge');
const fs = require('fs');
const User = require('../models/user');
const RevokedCertificate = require('../models/RevokedCertificate');
const { extractFromPkcs12Base64 } = require('../utils/keystore');
const { safeCertificateFromPem, isCertWithinValidity, isSelfSigned } = require('../utils/pki');

// Helper: SHA-256 hash buffer
function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest();
}

// ---- Digital Signatures (server-assisted) ----
// Signs an uploaded file using the user's private key stored in PKCS#12 keystore.
exports.signFile = async (req, res) => {
  try {
    const userId = req.user?.id;
    const password = req.body?.keystorePassword;
    const file = req.file;

    if (!userId) return res.status(401).json({ msg: 'Unauthorized' });
    if (!password) return res.status(400).json({ msg: 'Missing keystorePassword' });
    if (!file) return res.status(400).json({ msg: 'Missing file' });

    const user = await User.findById(userId);
    if (!user?.keystoreP12) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ msg: 'Keystore not found for user' });
    }

    // Certificate checks (validity + revocation)
    const certObj = safeCertificateFromPem(user.certificate);
    if (!certObj || !isCertWithinValidity(certObj) || !isSelfSigned(certObj)) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ msg: 'User certificate is invalid or expired' });
    }
    const revoked = await RevokedCertificate.findOne({ certificateSerial: certObj.serialNumber });
    if (revoked) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ msg: 'User certificate has been revoked' });
    }

    let privateKey;
    try {
      ({ privateKey } = extractFromPkcs12Base64(user.keystoreP12, password));
    } catch (e) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ msg: 'Invalid keystore password' });
    }

    const fileBuffer = fs.readFileSync(file.path);
    const md = forge.md.sha256.create();
    md.update(fileBuffer.toString('binary'));
    const signatureB64 = forge.util.encode64(privateKey.sign(md));

    fs.unlinkSync(file.path);

    return res.json({
      msg: 'File signed successfully',
      signature: signatureB64,
      certificate: user.certificate,
    });
  } catch (err) {
    console.error('[signFile] error:', err);
    return res.status(500).json({ msg: 'Error signing file' });
  }
};

// ---- Hybrid Encryption (RSA-OAEP + AES-256-GCM) ----
exports.encryptFile = async (req, res) => {
  try {
    const file = req.file;
    const recipientCertificatePem = req.body?.recipientCertificate;
    if (!file) return res.status(400).json({ msg: 'Missing file' });
    if (!recipientCertificatePem) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ msg: 'Missing recipientCertificate' });
    }

    const certObj = safeCertificateFromPem(recipientCertificatePem);
    if (!certObj) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ msg: 'Invalid recipient certificate PEM' });
    }
    if (!isCertWithinValidity(certObj) || !isSelfSigned(certObj)) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ msg: 'Recipient certificate is invalid/expired' });
    }
    const revoked = await RevokedCertificate.findOne({ certificateSerial: certObj.serialNumber });
    if (revoked) {
      fs.unlinkSync(file.path);
      return res.status(400).json({ msg: 'Recipient certificate has been revoked' });
    }

    const fileBuffer = fs.readFileSync(file.path);

    const aesKey = crypto.randomBytes(32); // AES-256
    const iv = crypto.randomBytes(12); // GCM recommended size
    const cipher = crypto.createCipheriv('aes-256-gcm', aesKey, iv);
    const ciphertext = Buffer.concat([cipher.update(fileBuffer), cipher.final()]);
    const tag = cipher.getAuthTag();

    // Encrypt AES key with recipient public key (RSA-OAEP SHA-256)
    const recipientPublicKeyPem = forge.pki.publicKeyToPem(certObj.publicKey);
    const encryptedKey = crypto.publicEncrypt(
      {
        key: recipientPublicKeyPem,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256',
      },
      aesKey
    );

    const bundle = {
      version: 1,
      alg: 'RSA-OAEP(SHA-256) + AES-256-GCM',
      filename: file.originalname,
      fileSha256: sha256(fileBuffer).toString('hex'),
      encryptedKey: encryptedKey.toString('base64'),
      iv: iv.toString('base64'),
      tag: tag.toString('base64'),
      ciphertext: ciphertext.toString('base64'),
      recipientCertSerial: certObj.serialNumber,
      createdAt: new Date().toISOString(),
    };

    fs.unlinkSync(file.path);
    return res.json({ msg: 'File encrypted successfully', bundle });
  } catch (err) {
    console.error('[encryptFile] error:', err);
    return res.status(500).json({ msg: 'Error encrypting file' });
  }
};

exports.decryptFile = async (req, res) => {
  try {
    const userId = req.user?.id;
    const password = req.body?.keystorePassword;
    const bundleRaw = req.body?.bundle;

    if (!userId) return res.status(401).json({ msg: 'Unauthorized' });
    if (!password) return res.status(400).json({ msg: 'Missing keystorePassword' });
    if (!bundleRaw) return res.status(400).json({ msg: 'Missing bundle' });

    const bundle = typeof bundleRaw === 'string' ? JSON.parse(bundleRaw) : bundleRaw;
    const user = await User.findById(userId);
    if (!user?.keystoreP12) return res.status(400).json({ msg: 'Keystore not found for user' });

    let privateKeyForge;
    let userCert;
    try {
      ({ privateKey: privateKeyForge, certificate: userCert } = extractFromPkcs12Base64(user.keystoreP12, password));
    } catch {
      return res.status(400).json({ msg: 'Invalid keystore password' });
    }

    // Convert forge key to PEM and decrypt AES key
    const privateKeyPem = forge.pki.privateKeyToPem(privateKeyForge);
    const aesKey = crypto.privateDecrypt(
      {
        key: privateKeyPem,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256',
      },
      Buffer.from(bundle.encryptedKey, 'base64')
    );

    const iv = Buffer.from(bundle.iv, 'base64');
    const tag = Buffer.from(bundle.tag, 'base64');
    const ciphertext = Buffer.from(bundle.ciphertext, 'base64');

    const decipher = crypto.createDecipheriv('aes-256-gcm', aesKey, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);

    const computedHash = sha256(plaintext).toString('hex');
    const ok = !bundle.fileSha256 || computedHash === bundle.fileSha256;

    return res.json({
      msg: ok ? 'File decrypted successfully' : 'File decrypted, but hash mismatch (tampered?)',
      filename: bundle.filename || 'decrypted.bin',
      plaintextBase64: plaintext.toString('base64'),
      userCertificate: forge.pki.certificateToPem(userCert),
    });
  } catch (err) {
    console.error('[decryptFile] error:', err);
    return res.status(500).json({ msg: 'Error decrypting file' });
  }
};
