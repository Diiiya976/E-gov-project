// api.js - small helpers used by every page

var currency = "Rs. ";   // change this if you use another currency


// talks to the server and returns the answer as an object
// example: var events = await api("/api/events");
async function api(url, method, body) {
  var options = { method: method || "GET", headers: {} };

  if (body) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  var response = await fetch(url, options);
  var data = await response.json();

  if (response.ok == false) {
    var error = new Error(data.message || "Something went wrong.");
    error.status = response.status;
    throw error;
  }

  return data;
}


// ---------- dates ----------

function pad(number) {
  if (number < 10) {
    return "0" + number;
  }
  return "" + number;
}

function today() {
  var d = new Date();
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

// turns 2026-12-01T10:00 into "2026-12-01 at 10:00"
function timeText(time) {
  return time.replace("T", " at ");
}


// ---------- small helpers ----------

// stops text from the database from being treated as html
function clean(text) {
  text = String(text);
  text = text.replace(/&/g, "&amp;");
  text = text.replace(/</g, "&lt;");
  text = text.replace(/>/g, "&gt;");
  text = text.replace(/"/g, "&quot;");
  return text;
}

function feeText(fee) {
  if (Number(fee) == 0) {
    return "Free";
  }
  return currency + fee;
}
