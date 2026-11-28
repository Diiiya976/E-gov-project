// routes/public.js - things anyone can see or do (no login needed)

const express = require("express");
const mongoose = require("mongoose");
const rateLimit = require("express-rate-limit");
const Notice = require("../models/Notice");
const Event = require("../models/Event");
const Participant = require("../models/Participant");
const QRCode = require("qrcode");
const enroll = require("../enroll");
const { handle, fail, eventStatus } = require("../utils");

const router = express.Router();

// an event id in the url must look like a real mongodb id
router.param("id", function (req, res, next, id) {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Not found." });
  }
  next();
});

// the code inside a payment link must look like the ones we make (24 letters/numbers)
router.param("token", function (req, res, next, token) {
  if (!/^[a-f0-9]{24}$/.test(token)) {
    return res.status(404).json({ message: "Payment link not found." });
  }
  next();
});

// stops one person from filling the database with fake registrations
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  message: { message: "Too many registrations from this address. Please try later." }
});


// ---------- notices ----------

// the list of notices (without the pdf itself)
router.get("/notices", handle(async function (req, res) {
  const notices = await Notice.find().sort({ date: -1 });
  res.json(notices);
}));

// download the pdf of one notice
router.get("/notices/:id/file", handle(async function (req, res) {
  const notice = await Notice.findById(req.params.id).select("+fileData");

  if (!notice || !notice.hasFile) {
    throw fail(404, "File not found.");
  }

  res.set("Content-Type", "application/pdf");
  res.attachment(notice.fileName);
  res.send(notice.fileData);
}));


// ---------- events ----------

// only events that are open for registration
router.get("/events", handle(async function (req, res) {
  const events = await Event.find().sort({ time: 1 });
  const open = [];

  for (let i = 0; i < events.length; i++) {
    if (eventStatus(events[i]) === "Open") {
      open.push(events[i]);
    }
  }

  res.json(open);
}));

// one event (the QR code page uses this to show the amount)
router.get("/events/:id", handle(async function (req, res) {
  const event = await Event.findById(req.params.id);

  if (!event) {
    throw fail(404, "Event not found.");
  }

  const data = event.toJSON();
  data.status = eventStatus(event);
  res.json(data);
}));

// a person registers (this is what happens when they press "Proceed")
router.post("/events/:id/register", registerLimiter, handle(async function (req, res) {
  const event = await Event.findById(req.params.id);

  if (!event) {
    throw fail(404, "Event not found.");
  }

  const participant = await enroll(event, req.body, "Online", false);

  const result = {
    name: participant.name,
    eventTitle: event.title,
    amount: participant.amount,
    paymentStatus: participant.paymentStatus,
    reference: participant.reference
  };

  // paid event: make the QR code for THIS customer, it shows the amount when scanned
  if (participant.paymentStatus === "awaiting") {
    // BASE_URL in the .env file, or the address the customer is using
    const base = process.env.BASE_URL || (req.protocol + "://" + req.get("host"));
    const link = base.replace(/\/$/, "") + "/checkout.html?token=" + participant.payToken;

    result.token = participant.payToken;
    result.link = link;
    result.qr = await QRCode.toDataURL(link, { width: 400, margin: 2 });
  }

  res.status(201).json(result);
}));


// ---------- checkout (opened by scanning the QR code) ----------

// what the payment page shows: the amount comes from the database
router.get("/checkout/:token", handle(async function (req, res) {
  const p = await Participant.findOne({ payToken: req.params.token }).populate("event");

  if (!p || !p.event) {
    throw fail(404, "This payment link was not found or has expired.");
  }

  res.json({
    eventTitle: p.event.title,
    name: p.name,
    amount: p.amount,
    paymentStatus: p.paymentStatus,
    reference: p.reference
  });
}));

// the customer presses "Proceed to pay"
router.post("/checkout/:token/proceed", handle(async function (req, res) {
  const p = await Participant.findOne({ payToken: req.params.token }).populate("event");

  if (!p || !p.event) {
    throw fail(404, "This payment link was not found or has expired.");
  }

  if (p.paymentStatus === "awaiting") {
    if (eventStatus(p.event) !== "Open") {
      throw fail(400, "Registration for this event is closed.");
    }

    // ---------------------------------------------------------------
    // This is the place to connect a payment service (eSewa, Khalti ...):
    // send the customer there and only continue after it confirms.
    // For now the person is saved as "pending" and staff confirm the money.
    // ---------------------------------------------------------------
    p.paymentStatus = "pending";
    await p.save();
  }

  res.json({
    eventTitle: p.event.title,
    name: p.name,
    amount: p.amount,
    paymentStatus: p.paymentStatus,
    reference: p.reference
  });
}));

module.exports = router;