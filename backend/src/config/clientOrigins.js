const localOrigin = "http://localhost:5173";
const configuredOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

module.exports = [...new Set([localOrigin, ...configuredOrigins])];
