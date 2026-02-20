const crypto = require('crypto');

function generateTrustfunDiscriminators() {
  console.log('🔍 Generating Trustfun discriminators...');

  // Generate Global account discriminator
  const globalHash = crypto.createHash('sha256').update('account:Global').digest();
  const globalDiscriminator = globalHash.slice(0, 8);

  console.log('📊 Trustfun Global discriminator:', Array.from(globalDiscriminator));
  console.log('📊 Trustfun Global discriminator hex:', globalDiscriminator.toString('hex'));

  // Generate BondingCurve account discriminator  
  const bondingCurveHash = crypto.createHash('sha256').update('account:BondingCurve').digest();
  const bondingCurveDiscriminator = bondingCurveHash.slice(0, 8);

  console.log('📊 Trustfun BondingCurve discriminator:', Array.from(bondingCurveDiscriminator));
  console.log('📊 Trustfun BondingCurve discriminator hex:', bondingCurveDiscriminator.toString('hex'));

  // Generate instruction discriminators
  const initializeHash = crypto.createHash('sha256').update('global:initialize_global_state').digest();
  const initializeDiscriminator = initializeHash.slice(0, 8);

  console.log('📊 Trustfun initialize_global_state discriminator:', Array.from(initializeDiscriminator));
  console.log('📊 Trustfun initialize_global_state discriminator hex:', initializeDiscriminator.toString('hex'));

  const createTokenHash = crypto.createHash('sha256').update('global:create_token').digest();
  const createTokenDiscriminator = createTokenHash.slice(0, 8);

  console.log('📊 Trustfun create_token discriminator:', Array.from(createTokenDiscriminator));
  console.log('📊 Trustfun create_token discriminator hex:', createTokenDiscriminator.toString('hex'));

  // Compare with Trustfun discriminator we found
  const pumpfunGlobalDiscriminator = [167, 232, 232, 177, 200, 108, 114, 127];
  console.log('');
  console.log('🔍 Comparison:');
  console.log('📍 Trustfun Global:', pumpfunGlobalDiscriminator);
  console.log('📍 Trustfun Global:', Array.from(globalDiscriminator));
  console.log('📍 Match?', JSON.stringify(Array.from(globalDiscriminator)) === JSON.stringify(pumpfunGlobalDiscriminator));
}

generateTrustfunDiscriminators();