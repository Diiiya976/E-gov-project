// pay.js - the registration page
// step 1: the customer enters their information
// step 2: a QR code with the amount is shown, the customer scans it (or presses Proceed)

// the event id is in the link: pay.html?event=123abc
var params = new URLSearchParams(window.location.search);
var eventId = params.get("event");

// the secret code of this customer's QR code (set after step 1)
var paymentToken = "";
var timer = null;


async function loadEvent() {
  var message = document.getElementById("message");

  if (eventId == null) {
    message.innerHTML = "This link is not complete. Please go back to the website and choose an event.";
    return;
  }

  try {
    var ev = await api("/api/events/" + eventId);
  } catch (error) {
    message.innerHTML = "Sorry, we could not find this event.";
    return;
  }

  // the registration window must be open
  if (ev.status == "Closed") {
    message.innerHTML = "Sorry, registration for <b>" + clean(ev.title) + "</b> is closed.";
    return;
  }
  if (ev.status == "Scheduled") {
    message.innerHTML = "Registration for <b>" + clean(ev.title) + "</b> opens on " + ev.publishDate + ".";
    return;
  }

  document.getElementById("event-title").innerHTML = clean(ev.title);
  document.getElementById("event-desc").innerHTML = clean(ev.description);
  document.getElementById("event-time").innerHTML = timeText(ev.time);
  document.getElementById("event-deadline").innerHTML = ev.deadline;
  document.getElementById("event-amount").innerHTML = feeText(ev.fee);

  // the button says what will happen next
  var button = document.getElementById("continue-btn");
  if (Number(ev.fee) == 0) {
    button.innerHTML = "Register";
  } else {
    button.innerHTML = "Continue to payment (" + feeText(ev.fee) + ")";
  }

  message.style.display = "none";
  document.getElementById("event-section").style.display = "block";
}


// step 1: the customer sent their information
async function submitForm() {
  var button = document.getElementById("continue-btn");
  var errorBox = document.getElementById("form-error");

  errorBox.innerHTML = "";
  button.disabled = true;   // stops double clicking

  var person = {
    name: document.getElementById("full-name").value,
    email: document.getElementById("email").value,
    phone: document.getElementById("phone").value,
    address: document.getElementById("address").value,
    gender: document.getElementById("gender").value
  };

  try {
    var result = await api("/api/events/" + eventId + "/register", "POST", person);
  } catch (error) {
    errorBox.innerHTML = error.message;
    button.disabled = false;
    return;
  }

  if (result.paymentStatus == "awaiting") {
    showPayment(result);
  } else {
    showSuccess(result);
  }
}


// step 2: show the QR code and the amount
function showPayment(result) {
  paymentToken = result.token;

  document.getElementById("payment-title").innerHTML = clean(result.eventTitle);
  document.getElementById("payment-name").innerHTML = clean(result.name);
  document.getElementById("payment-amount").innerHTML = feeText(result.amount);
  document.getElementById("payment-qr").src = result.qr;

  document.getElementById("event-section").style.display = "none";
  document.getElementById("payment-section").style.display = "block";

  // if the customer proceeds on their phone, this page notices by itself (checks every 3 seconds)
  timer = setInterval(checkPayment, 3000);
}

async function checkPayment() {
  try {
    var data = await api("/api/checkout/" + paymentToken);
  } catch (error) {
    return;
  }

  if (data.paymentStatus != "awaiting") {
    clearInterval(timer);
    showSuccess(data);
  }
}

// the customer pressed "Proceed to pay" on this page
async function proceedToPay() {
  var button = document.getElementById("proceed-btn");
  var errorBox = document.getElementById("payment-error");

  errorBox.innerHTML = "";
  button.disabled = true;

  try {
    var data = await api("/api/checkout/" + paymentToken + "/proceed", "POST");
  } catch (error) {
    errorBox.innerHTML = error.message;
    button.disabled = false;
    return;
  }

  clearInterval(timer);
  showSuccess(data);
}


// the registration is complete
function showSuccess(result) {
  var html = "<h3>Thank you, " + clean(result.name) + "!</h3>";
  html += "<p>You are registered for this event.</p>";
  html += "<p><b>Your reference:</b> " + result.reference + "</p>";

  if (result.paymentStatus == "pending") {
    html += "<p><b>Amount:</b> " + feeText(result.amount) + "</p>";
    html += "<p>Payment status: <b>waiting for confirmation</b>. Please keep this reference. The ward office staff will confirm your payment.</p>";
  } else if (result.paymentStatus == "paid") {
    html += "<p>Your payment of " + feeText(result.amount) + " is confirmed.</p>";
  } else {
    html += "<p>This event is free, nothing to pay.</p>";
  }

  document.getElementById("event-section").style.display = "none";
  document.getElementById("payment-section").style.display = "none";
  document.getElementById("success-section").innerHTML = html;
  document.getElementById("success-section").style.display = "block";
}


loadEvent();
