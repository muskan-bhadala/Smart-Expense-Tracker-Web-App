const jwt = require("jsonwebtoken");

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Please sign in." });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET || "local-development-secret");
    next();
  } catch {
    return res.status(401).json({ error: "Session expired. Please sign in again." });
  }
}
module.exports = { auth };
