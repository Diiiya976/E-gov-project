const mongoose = require("mongoose");
const { jsonOptions } = require("../utils");

const participantSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, default: "", trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true, maxlength: 200 },
    gender: { type: String, required: true, enum: ["female", "male", "other"] },

    // how the person registered
    method: { type: String, required: true, enum: ["Online", "In-Office"] },

    // the fee at the time of registration (copied from the event)
    amount: { type: Number, required: true, min: 0 },
    // awaiting = details entered, QR code shown, customer has not pressed Proceed yet
    // pending  = customer pressed Proceed, staff still has to confirm the money
    // paid     = staff confirmed the payment (or it was paid in cash at the office)
    paymentStatus: { type: String, required: true, enum: ["free", "awaiting", "pending", "paid"] },
    paidAt: { type: Date },

    // secret code inside the customer's QR code link
    payToken: { type: String, index: true }
  },
  { timestamps: true, toJSON: jsonOptions }
);

// the same phone number cannot register twice for the same event
participantSchema.index({ event: 1, phone: 1 }, { unique: true });

// people who never pressed Proceed are deleted by MongoDB after 24 hours
participantSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 24 * 60 * 60, partialFilterExpression: { paymentStatus: "awaiting" } }
);

// short code shown to the person and written on receipts, like REF-A1B2C3
participantSchema.virtual("reference").get(function () {
  return "REF-" + this._id.toString().slice(-6).toUpperCase();
});

module.exports = mongoose.model("Participant", participantSchema);