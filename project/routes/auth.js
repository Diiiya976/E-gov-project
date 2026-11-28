// routes/auth.js - staff login and logout

const express = require("express");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const User = require("../models/User");
const { handle, fail, text } = require("../utils");

const router = express.Router();

// stops people from guessing passwords (10 tries per 15 minutes)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { message: "Too many login attempts. Please try again later." }
});

router.post("/login", loginLimiter, handle(async function (req, res) {
  const email = text(req.body.email).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";

  const user = await User.findOne({ email: email });

  // same message for wrong email and wrong password
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw fail(401, "Wrong email or password.");
  }

  // start a fresh session for the logged-in user
  req.session.regenerate(function (err) {
    if (err) {
      return res.status(500).json({ message: "Could not log in." });
    }
    req.session.userId = user._id.toString();
    res.json({ message: "Logged in", email: user.email });
  });
}));

router.post("/logout", function (req, res) {
  req.session.destroy(function () {
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out" });
  });
});

// the dashboard uses this to check if the staff member is logged in
router.get("/me", function (req, res) {
  if (req.session && req.session.userId) {
    return res.json({ loggedIn: true });
  }
  res.status(401).json({ loggedIn: false });
});

module.exports = router;
