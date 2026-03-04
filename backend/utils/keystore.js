const forge = require('node-forge');

// Create a password-protected PKCS#12 keystore (.p12) containing private key + certificate.
function createPkcs12Base64(privateKey, certificate, password) {
  const p12Asn1 = forge.pkcs12.toPkcs12Asn1(
    privateKey,
    certificate,
    password,
    { algorithm: '3des' }
  );
  const der = forge.asn1.toDer(p12Asn1).getBytes();
  return forge.util.encode64(der);
}

// Extract the private key + certificate from a base64 p12 using password.
function extractFromPkcs12Base64(p12Base64, password) {
  const der = forge.util.decode64(p12Base64);
  const asn1 = forge.asn1.fromDer(der);
  const p12 = forge.pkcs12.pkcs12FromAsn1(asn1, false, password);

  // private key
  const keyBags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag });
  const keyBag = keyBags[forge.pki.oids.pkcs8ShroudedKeyBag]?.[0];
  if (!keyBag?.key) throw new Error('Private key not found in keystore');

  // certificate
  const certBags = p12.getBags({ bagType: forge.pki.oids.certBag });
  const certBag = certBags[forge.pki.oids.certBag]?.[0];
  if (!certBag?.cert) throw new Error('Certificate not found in keystore');

  return { privateKey: keyBag.key, certificate: certBag.cert };
}

module.exports = {
  createPkcs12Base64,
  extractFromPkcs12Base64,
};
