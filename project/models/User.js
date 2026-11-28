const mongoose = require("mongoose");

// staff accounts (the password is stored hashed, never as plain text)
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true }
});

module.exports = mongoose.model("User", userSchema);
