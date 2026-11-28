// only lets logged-in staff continue
function requireLogin(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  res.status(401).json({ message: "Please log in first." });
}

module.exports = requireLogin;
