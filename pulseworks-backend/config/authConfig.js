const TOKEN_TTL_SECONDS = 60 * 60;

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes of random data.");
  }

  return secret;
};

module.exports = {
  TOKEN_TTL_SECONDS,
  getJwtSecret,
};
