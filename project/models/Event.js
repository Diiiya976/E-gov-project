const mongoose = require("mongoose");
const { jsonOptions } = require("../utils");

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    time: { type: String, required: true },          // like 2026-12-01T10:00
    fee: { type: Number, required: true, min: 0 },   // 0 means free
    publishDate: { type: String, required: true },   // like 2026-11-26
    deadline: { type: String, required: true }
  },
  { timestamps: true, toJSON: jsonOptions }
);

module.exports = mongoose.model("Event", eventSchema);
