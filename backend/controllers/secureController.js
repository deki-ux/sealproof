const crypto = require('crypto');
const forge = require('node-forge');
const User = require('../models/user');
const SecureMessage = require('../models/SecureMessage');
const ReplayNonce = require('../models/ReplayNonce');
const { extractFromPkcs12Base64 } = require('../utils/keystore');

function hkdf(secret, salt, info, length = 32) {
  // Node >= 16 supports hkdfSync
  return crypto.hkdfSync('sha256', secret, salt, Buffer.from(info, 'utf8'), length);
}

function sha256hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

// Demonstration endpoint: simulates an ECDHE-based secure message with forward secrecy.
// NOTE: For coursework demo, server decrypts BOTH sender and recipient keystores using provided passwords
// to simulate multi-user workflows and verification.
exports.sendSecureMessage = async (req, res) => {
  try {
    const senderId = req.user?.id;
    const { recipientEmail, plaintext, senderKeystorePassword, recipientKeystorePassword } = req.body;

    if (!senderId) return res.status(401).json({ msg: 'Unauthorized' });
    if (!recipientEmail || !plaintext) return res.status(400).json({ msg: 'Missing recipientEmail or plaintext' });
    if (!senderKeystorePassword || !recipientKeystorePassword) {
      return res.status(400).json({ msg: 'Missing senderKeystorePassword or recipientKeystorePassword (demo requirement)' });
    }

    const sender = await User.findById(senderId);
    const recipient = await User.findOne({ email: recipientEmail });
    if (!sender || !recipient) return res.status(404).json({ msg: 'Sender or recipient not found' });

    // Load both identities from PKCS#12 (demo)
    let senderPriv, senderCert, recipientPriv, recipientCert;
    try {
      ({ privateKey: senderPriv, certificate: senderCert } = extractFromPkcs12Base64(sender.keystoreP12, senderKeystorePassword));
      ({ privateKey: recipientPriv } = extractFromPkcs12Base64(recipient.keystoreP12, recipientKeystorePassword));
      // We only need recipient's cert from DB (avoids mismatch)
      recipientCert = forge.pki.certificateFromPem(recipient.certificate);
    } catch {
      return res.status(400).json({ msg: 'Invalid keystore password(s)' });
    }

    // Ephemeral ECDH key exchange (forward secrecy)
    const senderECDH = crypto.createECDH('prime256v1');
    senderECDH.generateKeys();
    const recipientECDH = crypto.createECDH('prime256v1');
    recipientECDH.generateKeys();

    const sharedSecret = senderECDH.computeSecret(recipientECDH.getPublicKey());
    const nonce = crypto.randomBytes(16);
    const timestamp = new Date().toISOString();
    const aesKey = hkdf(sharedSecret, nonce, 'SealProof-ECDHE-Message', 32);

    // Encrypt message
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', aesKey, iv);
    const ciphertext = Buffer.concat([cipher.update(Buffer.from(plaintext, 'utf8')), cipher.final()]);
    const tag = cipher.getAuthTag();

    // Store recipient ephemeral private key encrypted to recipient RSA public key (demo only)
    const recipientPubPem = forge.pki.publicKeyToPem(recipientCert.publicKey);
    const recipientEphemeralPrivEnc = crypto.publicEncrypt(
      {
        key: recipientPubPem,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256',
      },
      recipientECDH.getPrivateKey()
    );

    // MITM mitigation: sign transcript using sender static RSA key
    const transcript = Buffer.concat([
      senderECDH.getPublicKey(),
      recipientECDH.getPublicKey(),
      nonce,
      Buffer.from(timestamp, 'utf8'),
    ]);
    const senderPrivPem = forge.pki.privateKeyToPem(senderPriv);
    const signature = crypto.sign('sha256', transcript, senderPrivPem);

    const packet = {
      version: 1,
      curve: 'prime256v1',
      sender: { id: sender._id.toString(), email: sender.email, certSerial: sender.certificateSerial },
      recipient: { id: recipient._id.toString(), email: recipient.email, certSerial: recipient.certificateSerial },
      senderEphemeralPub: senderECDH.getPublicKey('base64'),
      recipientEphemeralPub: recipientECDH.getPublicKey('base64'),
      recipientEphemeralPrivEnc: recipientEphemeralPrivEnc.toString('base64'),
      nonce: nonce.toString('base64'),
      timestamp,
      signature: signature.toString('base64'),
      alg: 'ECDHE(P-256) + HKDF-SHA256 + AES-256-GCM',
      iv: iv.toString('base64'),
      tag: tag.toString('base64'),
      ciphertext: ciphertext.toString('base64'),
    };

    const saved = await SecureMessage.create({
      sender: sender._id,
      recipient: recipient._id,
      packet,
    });

    return res.json({ msg: 'Secure message created (forward secrecy demo)', messageId: saved._id, packet });
  } catch (err) {
    console.error('[sendSecureMessage] error:', err);
    return res.status(500).json({ msg: 'Error creating secure message' });
  }
};

// Verifies sender signature, checks replay (nonce), and decrypts the message.
exports.verifyAndDecrypt = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { messageId, recipientKeystorePassword } = req.body;
    if (!userId) return res.status(401).json({ msg: 'Unauthorized' });
    if (!messageId || !recipientKeystorePassword) return res.status(400).json({ msg: 'Missing messageId or recipientKeystorePassword' });

    const msgDoc = await SecureMessage.findById(messageId).populate('sender').populate('recipient');
    if (!msgDoc) return res.status(404).json({ msg: 'Message not found' });
    if (msgDoc.recipient._id.toString() !== userId) return res.status(403).json({ msg: 'Not the recipient' });

    const packet = msgDoc.packet;
    const senderCertPem = msgDoc.sender.certificate;
    const senderCert = forge.pki.certificateFromPem(senderCertPem);

    // Replay defense: nonce must be unique (we store hash for 1 hour)
    const nonceBuf = Buffer.from(packet.nonce, 'base64');
    const nonceHash = sha256hex(nonceBuf);
    const already = await ReplayNonce.findOne({ nonceHash });
    if (already) return res.status(400).json({ msg: 'Replay detected: nonce already used' });

    // Timestamp freshness check (5 min)
    const ts = new Date(packet.timestamp).getTime();
    if (!Number.isFinite(ts)) return res.status(400).json({ msg: 'Invalid timestamp' });
    const ageMs = Math.abs(Date.now() - ts);
    if (ageMs > 5 * 60 * 1000) return res.status(400).json({ msg: 'Message timestamp too old (possible replay)' });

    // Verify sender signature over transcript
    const transcript = Buffer.concat([
      Buffer.from(packet.senderEphemeralPub, 'base64'),
      Buffer.from(packet.recipientEphemeralPub, 'base64'),
      nonceBuf,
      Buffer.from(packet.timestamp, 'utf8'),
    ]);
    const senderPubPem = forge.pki.publicKeyToPem(senderCert.publicKey);
    const sigOk = crypto.verify('sha256', transcript, senderPubPem, Buffer.from(packet.signature, 'base64'));
    if (!sigOk) return res.status(400).json({ msg: 'Signature invalid (possible MITM/tampering)' });

    // Decrypt recipient keystore to simulate recipient side (demo)
    const recipient = await User.findById(userId);
    let recipientPriv;
    try {
      ({ privateKey: recipientPriv } = extractFromPkcs12Base64(recipient.keystoreP12, recipientKeystorePassword));
    } catch {
      return res.status(400).json({ msg: 'Invalid recipient keystore password' });
    }

    // Compute shared secret using recipient ephemeral private key (stored only in packet for demo? No.)
    // In real systems, recipient would have its own ephemeral private key. Here we simulate by regenerating it is impossible.
    // So for demo, we store recipientEphemeralPrivEncrypted? To keep it simple, we include recipientEphemeralPriv in DB encrypted by recipient RSA.
    // (Implemented below as packet.recipientEphemeralPrivEnc)
    if (!packet.recipientEphemeralPrivEnc) {
      return res.status(400).json({ msg: 'Packet missing recipient ephemeral private key (demo data)' });
    }

    const recipientPrivPem = forge.pki.privateKeyToPem(recipientPriv);
    const recipientEphemeralPriv = crypto.privateDecrypt(
      {
        key: recipientPrivPem,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256',
      },
      Buffer.from(packet.recipientEphemeralPrivEnc, 'base64')
    );

    const recipientECDH = crypto.createECDH(packet.curve || 'prime256v1');
    recipientECDH.setPrivateKey(recipientEphemeralPriv);
    const sharedSecret = recipientECDH.computeSecret(Buffer.from(packet.senderEphemeralPub, 'base64'));
    const aesKey = hkdf(sharedSecret, nonceBuf, 'SealProof-ECDHE-Message', 32);

    const iv = Buffer.from(packet.iv, 'base64');
    const tag = Buffer.from(packet.tag, 'base64');
    const ciphertext = Buffer.from(packet.ciphertext, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', aesKey, iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');

    // Store nonce to prevent replay
    await ReplayNonce.create({ nonceHash });

    return res.json({ msg: 'Secure message verified and decrypted', plaintext });
  } catch (err) {
    console.error('[verifyAndDecrypt] error:', err);
    return res.status(500).json({ msg: 'Error verifying/decrypting message' });
  }
};
