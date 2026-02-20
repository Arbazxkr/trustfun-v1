// TrustFun Metadata Authority Configuration
// This key controls all token metadata updates (like trustfun's approach)

export const TRUSTFUN_METADATA_AUTHORITY = "7wRfe8AYRH8Spg7rwMBdkSPcqodgp23zC1qGDoo6deQW";

// Metadata update settings
export const METADATA_CONFIG = {
  authority: TRUSTFUN_METADATA_AUTHORITY,
  programId: "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s", // Metaplex Token Metadata Program
  updateAuthority: TRUSTFUN_METADATA_AUTHORITY,
  dataAuthority: TRUSTFUN_METADATA_AUTHORITY,
};

// Security notes:
// - Keep the private key secure in trustfun-metadata-authority.json
// - Don't commit the private key to git
// - Use environment variables in production
// - Backup the keypair safely 