const mongoose = require("mongoose");
const { jsonOptions } = require("../utils");

const noticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 3000 },
    date: { type: String, required: true },   // like 2026-12-01

    // the pdf is saved inside the database itself
    hasFile: { type: Boolean, default: false },
    fileName: { type: String, default: "" },
    fileData: { type: Buffer, select: false }  // select:false = not loaded unless asked for
  },
  { timestamps: true, toJSON: jsonOptions }
);

module.exports = mongoose.model("Notice", noticeSchema);
