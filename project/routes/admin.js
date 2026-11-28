// routes/admin.js - everything here needs a staff login

const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");

const requireLogin = require("../middleware/auth");
const Notice = require("../models/Notice");
const Event = require("../models/Event");
const Participant = require("../models/Participant");
const enroll = require("../enroll");
const { handle, fail, text, isDate, isDateTime, eventStatus } = require("../utils");

const router = express.Router();

// every route in this file needs a login
router.use(requireLogin);

router.param("id", function (req, res, next, id) {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Not found." });
  }
  next();
});

// pdf uploads are kept in memory and then saved into mongodb (max 5MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});


// ---------- notices ----------

router.post("/notices", upload.single("file"), handle(async function (req, res) {
  const title = text(req.body.title);
  const description = text(req.body.description);
  const date = text(req.body.date);

  if (title === "" || title.length > 150) {
    throw fail(400, "Please enter a title (max 150 letters).");
  }
  if (description === "" || description.length > 3000) {
    throw fail(400, "Please enter a description (max 3000 letters).");
  }
  if (!isDate(date)) {
    throw fail(400, "Please choose a valid date.");
  }

  const notice = { title: title, description: description, date: date };

  // if a pdf was attached
  if (req.file) {
    // a real pdf file starts with the letters %PDF
    const start = req.file.buffer.subarray(0, 4).toString();
    if (start !== "%PDF") {
      throw fail(400, "The attached file is not a PDF.");
    }

    let fileName = path.basename(req.file.originalname).replace(/[^\w.\- ]/g, "_");
    if (!fileName.toLowerCase().endsWith(".pdf")) {
      fileName += ".pdf";
    }

    notice.hasFile = true;
    notice.fileName = fileName.slice(-100);
    notice.fileData = req.file.buffer;
  }

  const saved = await Notice.create(notice);
  res.status(201).json(saved);
}));

router.delete("/notices/:id", handle(async function (req, res) {
  await Notice.findByIdAndDelete(req.params.id);
  res.json({ message: "Notice deleted." });
}));


// ---------- events ----------

// all events (open, scheduled and closed) with the number of participants
router.get("/events", handle(async function (req, res) {
  const events = await Event.find().sort({ time: -1 });

  // count participants for every event in one go
  // (people who only entered their details and never pressed Proceed are not counted)
  const counts = await Participant.aggregate([
    { $match: { paymentStatus: { $ne: "awaiting" } } },
    { $group: { _id: "$event", count: { $sum: 1 } } }
  ]);

  const countById = {};
  for (let i = 0; i < counts.length; i++) {
    countById[counts[i]._id.toString()] = counts[i].count;
  }

  const list = [];
  for (let j = 0; j < events.length; j++) {
    const data = events[j].toJSON();
    data.status = eventStatus(events[j]);
    data.participantCount = countById[data.id.toString()] || 0;
    list.push(data);
  }

  res.json(list);
}));

router.post("/events", handle(async function (req, res) {
  const title = text(req.body.title);
  const description = text(req.body.description);
  const time = text(req.body.time);
  const publishDate = text(req.body.publishDate);
  const deadline = text(req.body.deadline);
  // the fee can arrive as a number or as text like "25"
  let fee = req.body.fee;
  if (typeof fee === "string") {
    fee = fee.trim() === "" ? NaN : Number(fee);
  }

  if (title === "" || title.length > 150) {
    throw fail(400, "Please enter a title (max 150 letters).");
  }
  if (description === "" || description.length > 3000) {
    throw fail(400, "Please enter a description (max 3000 letters).");
  }
  if (!isDateTime(time)) {
    throw fail(400, "Please choose the date and time of the event.");
  }
  if (!isDate(publishDate) || !isDate(deadline)) {
    throw fail(400, "Please choose the publishing date and the deadline.");
  }
  if (typeof fee !== "number" || isNaN(fee) || fee < 0 || fee > 1000000) {
    throw fail(400, "The fee must be 0 or more.");
  }
  if (deadline < publishDate) {
    throw fail(400, "The deadline cannot be before the publishing date.");
  }
  // time looks like 2026-12-01T10:00, the first 10 letters are the date
  if (deadline > time.substring(0, 10)) {
    throw fail(400, "The deadline cannot be after the event date.");
  }

  const event = await Event.create({
    title: title,
    description: description,
    time: time,
    fee: fee,
    publishDate: publishDate,
    deadline: deadline
  });

  res.status(201).json(event);
}));

router.delete("/events/:id", handle(async function (req, res) {
  await Participant.deleteMany({ event: req.params.id });
  await Event.findByIdAndDelete(req.params.id);
  res.json({ message: "Event and its participants deleted." });
}));

// ---------- participants ----------

router.get("/events/:id/participants", handle(async function (req, res) {
  const people = await Participant.find({ event: req.params.id, paymentStatus: { $ne: "awaiting" } }).sort({ createdAt: 1 });
  res.json(people);
}));

// in-office registration (staff types in the details of a person at the counter)
router.post("/events/:id/participants", handle(async function (req, res) {
  const event = await Event.findById(req.params.id);

  if (!event) {
    throw fail(404, "Event not found.");
  }

  const paidInCash = req.body.payment === "paid";
  const participant = await enroll(event, req.body, "In-Office", paidInCash);

  res.status(201).json(participant);
}));

// staff confirms that a pending payment was received
router.patch("/participants/:id/paid", handle(async function (req, res) {
  const participant = await Participant.findById(req.params.id);

  if (!participant) {
    throw fail(404, "Participant not found.");
  }
  if (participant.paymentStatus !== "pending") {
    throw fail(400, "This payment is not pending.");
  }

  participant.paymentStatus = "paid";
  participant.paidAt = new Date();
  await participant.save();

  res.json(participant);
}));

module.exports = router;