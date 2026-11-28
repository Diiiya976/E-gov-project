// server.js - starts the Ward 06 website

require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
const bcrypt = require("bcryptjs");
const path = require("path");

const User = require("./models/User");

const app = express();

// the website needs these settings from the .env file
if (!process.env.MONGODB_URI || !process.env.SESSION_SECRET) {
  console.log("Please set MONGODB_URI and SESSION_SECRET in the .env file.");
  process.exit(1);
}

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(express.json());

// login sessions are saved in mongodb
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI }),
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 8 * 60 * 60 * 1000   // 8 hours
  }
}));

// api routes
app.use("/api", require("./routes/auth"));
app.use("/api", require("./routes/public"));
app.use("/api/admin", require("./routes/admin"));

// unknown api address
app.use("/api", function (req, res) {
  res.status(404).json({ message: "Not found." });
});

// the website files (html, css, js)
app.use(express.static(path.join(__dirname, "public")));

// error handler - every error from the routes ends up here
app.use(function (err, req, res, next) {
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "The PDF is too big. Maximum size is 5MB." });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: "Some information is missing or wrong." });
  }
  if (err.status && err.status < 500) {
    return res.status(err.status).json({ message: err.message });
  }

  console.log(err);
  res.status(500).json({ message: "Something went wrong on the server." });
});


// makes sure the staff account from the .env file exists
async function createStaffUser() {
  const email = (process.env.STAFF_EMAIL || "").toLowerCase();
  const password = process.env.STAFF_PASSWORD || "";

  if (email === "" || password === "") {
    console.log("No STAFF_EMAIL / STAFF_PASSWORD in .env, so no staff account was created.");
    return;
  }

  const user = await User.findOne({ email: email });

  if (user == null) {
    const hash = await bcrypt.hash(password, 10);
    await User.create({ email: email, passwordHash: hash });
    console.log("Staff account created: " + email);
  } else if (!(await bcrypt.compare(password, user.passwordHash))) {
    // the password in .env was changed, so update it
    user.passwordHash = await bcrypt.hash(password, 10);
    await user.save();
    console.log("Staff password updated for: " + email);
  }
}

async function start() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to MongoDB");

  await createStaffUser();

  const port = process.env.PORT || 3000;
  app.listen(port, function () {
    console.log("Website running at http://localhost:" + port);
  });
}

start().catch(function (err) {
  console.log("Could not start the server:", err.message);
  process.exit(1);
});
