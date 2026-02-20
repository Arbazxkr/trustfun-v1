const crypto = require('crypto');

// Generate a strong JWT secret with all required character types
const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const lowercase = 'abcdefghijklmnopqrstuvwxyz';
const numbers = '0123456789';
const special = '!@#$%^&*()_+-=[]{}|;:,.<>?';
const allChars = uppercase + lowercase + numbers + special;

let secret = '';
// Ensure at least one of each required type
secret += uppercase[Math.floor(Math.random() * uppercase.length)];
secret += lowercase[Math.floor(Math.random() * lowercase.length)];
secret += numbers[Math.floor(Math.random() * numbers.length)];
secret += special[Math.floor(Math.random() * special.length)];

// Fill the rest randomly (total 64 chars)
for (let i = 4; i < 64; i++) {
  secret += allChars[Math.floor(Math.random() * allChars.length)];
}

// Shuffle the string to randomize position of required chars
secret = secret.split('').sort(() => Math.random() - 0.5).join('');

console.log('=== NEW JWT SECRET ===');
console.log(secret);
console.log('');
console.log('Validation check:');
console.log('- Length:', secret.length);
console.log('- Contains uppercase:', /[A-Z]/.test(secret));
console.log('- Contains lowercase:', /[a-z]/.test(secret));
console.log('- Contains numbers:', /[0-9]/.test(secret));
console.log('- Contains special chars:', /[!@#$%^&*()_+\-=[\]{}|;:,.<>?]/.test(secret));
console.log('');
console.log('Copy the secret above and update it in your Render dashboard:');
console.log('1. Go to Render Dashboard > Trustfun-backend > Environment');
console.log('2. Update JWT_SECRET with the new value');
console.log('3. The service will automatically redeploy');