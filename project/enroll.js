// enroll.js - checks a person's details and saves them as a participant

const crypto = require("crypto");
const Participant = require("./models/Participant");
const { fail, text, eventStatus } = require("./utils");

// method is "Online" (customer on the website) or "In-Office" (staff at the counter)
// paidInCash is only used for in-office registration of paid events
async function enroll(event, body, method, paidInCash) {
  if (eventStatus(event) !== "Open") {
    throw fail(400, "Registration for this event is not open.");
  }

  const name = text(body.name);
  const email = text(body.email).toLowerCase();
  const phone = text(body.phone).replace(/[\s-]/g, "");   // remove spaces and dashes
  const address = text(body.address);
  const gender = text(body.gender);

  if (name.length < 2 || name.length > 100) {
    throw fail(400, "Please enter your full name.");
  }
  if (!/^\+?[0-9]{7,15}$/.test(phone)) {
    throw fail(400, "Please enter a valid phone number.");
  }
  if (method === "Online" && !/^\S+@\S+\.\S+$/.test(email)) {
    throw fail(400, "Please enter a valid email.");
  }
  if (email !== "" && !/^\S+@\S+\.\S+$/.test(email)) {
    throw fail(400, "The email does not look right.");
  }
  if (address.length < 2 || address.length > 200) {
    throw fail(400, "Please enter your address.");
  }
  if (["female", "male", "other"].indexOf(gender) === -1) {
    throw fail(400, "Please choose a gender.");
  }

  // the amount always comes from the event in the database (never from the browser)
  let paymentStatus = "free";
  let payToken;

  if (event.fee > 0) {
    if (method === "Online") {
      // the customer will now get a QR code and has to press Proceed
      paymentStatus = "awaiting";
      payToken = crypto.randomBytes(12).toString("hex");   // 24 random letters/numbers
    } else {
      paymentStatus = paidInCash ? "paid" : "pending";
    }
  }

  // someone who entered their details before but never pressed Proceed may start again
  const old = await Participant.findOne({ event: event._id, phone: phone });
  if (old && old.paymentStatus === "awaiting") {
    await old.deleteOne();
  }

  try {
    const participant = await Participant.create({
      event: event._id,
      name: name,
      email: email,
      phone: phone,
      address: address,
      gender: gender,
      method: method,
      amount: event.fee,
      paymentStatus: paymentStatus,
      payToken: payToken,
      paidAt: paymentStatus === "paid" ? new Date() : undefined
    });
    return participant;
  } catch (err) {
    if (err.code === 11000) {
      throw fail(409, "This phone number is already registered for this event.");
    }
    throw err;
  }
}

module.exports = enroll;