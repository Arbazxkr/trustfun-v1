const crypto = require('crypto');

// Anchor instruction discriminator generation
function generateInstructionDiscriminator(instructionName) {
  const preimage = `global:${instructionName}`;
  const hash = crypto.createHash('sha256').update(preimage).digest();
  return hash.slice(0, 8);
}

// Generate discriminator for create_token instruction
const discriminator = generateInstructionDiscriminator('create_token');
console.log('Instruction discriminator for create_token:');
console.log('Hex:', discriminator.toString('hex'));
console.log('Buffer:', Array.from(discriminator));
console.log('Base64:', discriminator.toString('base64')); 