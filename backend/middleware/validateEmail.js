// Validates that email has proper format: something@something.tld
// TLD must be 2-6 chars like .com .in .org .edu etc
const isValidEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  
  const local = parts[0];
  const domain = parts[1];
  
  if (local.length === 0 || local.length > 64) return false;
  if (!domain.includes('.')) return false;
  
  const domainParts = domain.split('.');
  const tld = domainParts[domainParts.length - 1];
  
  // TLD must be 2-6 letters only
  if (tld.length < 2 || tld.length > 6) return false;
  if (!/^[a-zA-Z]+$/.test(tld)) return false;
  
  // Domain part before TLD must exist
  const domainName = domainParts[domainParts.length - 2];
  if (!domainName || domainName.length === 0) return false;
  
  // No spaces allowed
  if (email.includes(' ')) return false;
  
  return true;
};

module.exports = { isValidEmail };
