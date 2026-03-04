const forge = require('node-forge');

function safeCertificateFromPem(pem) {
  try {
    return forge.pki.certificateFromPem(pem);
  } catch (e) {
    return null;
  }
}

function getCertSerialFromPem(pem) {
  const cert = safeCertificateFromPem(pem);
  if (!cert) return null;
  return cert.serialNumber;
}

function isCertWithinValidity(cert) {
  const now = new Date();
  return now >= cert.validity.notBefore && now <= cert.validity.notAfter;
}

function isSelfSigned(cert) {
  try {
    return cert.verify(cert);
  } catch {
    return false;
  }
}

module.exports = {
  safeCertificateFromPem,
  getCertSerialFromPem,
  isCertWithinValidity,
  isSelfSigned,
};
