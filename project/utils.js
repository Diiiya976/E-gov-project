// utils.js - small helper functions used by the server

// makes an error that carries a status code (400, 404 ...)
function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// turns a value from the browser into trimmed text
// (anything that is not a string, like an object, becomes empty text)
function text(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

// wraps a route so errors go to the error handler in server.js
function handle(fn) {
  return function (req, res, next) {
    fn(req, res, next).catch(next);
  };
}

// today's date like 2026-11-26 (uses the ward's timezone, not the server's)
function today() {
  const zone = process.env.TIMEZONE || "Asia/Kathmandu";
  return new Date().toLocaleDateString("en-CA", { timeZone: zone });
}

function isDate(text) {
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && !isNaN(new Date(text));
}

function isDateTime(text) {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text) && !isNaN(new Date(text));
}

// Scheduled = not published yet, Open = people can register, Closed = deadline passed
function eventStatus(ev) {
  const t = today();
  if (t < ev.publishDate) {
    return "Scheduled";
  }
  if (t > ev.deadline) {
    return "Closed";
  }
  return "Open";
}

// how documents are turned into JSON (_id becomes id)
const jsonOptions = {
  virtuals: true,
  versionKey: false,
  transform: function (doc, ret) {
    delete ret._id;
    delete ret.fileData;
  }
};

module.exports = { fail, text, handle, today, isDate, isDateTime, eventStatus, jsonOptions };
