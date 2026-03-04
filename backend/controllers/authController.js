const User = require('../models/user');
const bcrypt = require('bcryptjs');
const forge = require('node-forge');
const jwt = require('jsonwebtoken');
const { createPkcs12Base64 } = require('../utils/keystore');

exports.register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        // Password policy
        const valid =
            typeof password === 'string' &&
            password.length >= 8 &&
            /[a-z]/.test(password) &&
            /[A-Z]/.test(password) &&
            /[0-9]/.test(password) &&
            /[^A-Za-z0-9]/.test(password);
        if (!valid) {
            return res.status(400).json({
                msg: 'Password must be at least 8 characters long and include upper, lower, number, and special character.'
            });
        }

        const existing = await User.findOne({ email });
        if (existing) return res.status(400).json({ msg: 'User already exists' });

        const salt = await bcrypt.genSalt(10);
        const hashed = await bcrypt.hash(password, salt);

        // Generate RSA key pair
        const keypair = forge.pki.rsa.generateKeyPair(2048);
        const publicKeyPem = forge.pki.publicKeyToPem(keypair.publicKey);

        // Generate a self-signed certificate (demo CA pattern can be added later)
        const cert = forge.pki.createCertificate();
        cert.publicKey = keypair.publicKey;
        cert.serialNumber = (Date.now()).toString(16);
        cert.validity.notBefore = new Date();
        cert.validity.notAfter = new Date();
        cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

        const attrs = [
            { name: 'commonName', value: name },
            { name: 'emailAddress', value: email }
        ];
        cert.setSubject(attrs);
        cert.setIssuer(attrs);
        cert.sign(keypair.privateKey, forge.md.sha256.create());
        const certPem = forge.pki.certificateToPem(cert);

        // Secure key storage: password-protected PKCS#12 keystore (.p12)
        // NOTE: for coursework demo we reuse the user's password as the keystore password.
        const p12Base64 = createPkcs12Base64(keypair.privateKey, cert, password);

        const user = new User({
          name,
          email,
          password: hashed,
          publicKey: publicKeyPem,
          certificate: certPem,
          certificateSerial: cert.serialNumber,
          keystoreP12: p12Base64,
        });
        await user.save();

        // Return the certificate and the keystore for download (no raw private key exposed)
        res.json({
          msg: "Registered successfully",
          certificate: certPem,
          keystoreP12Base64: p12Base64,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ msg: 'User not found' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ msg: 'Invalid credentials' });

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '2h' });

        res.json({
            msg: "Login successful",
            token,
            user: { name: user.name, email: user.email, certificate: user.certificate }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ msg: "Server error" });
    }
};
