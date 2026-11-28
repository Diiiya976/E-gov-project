// checkout.js - the page that opens when a customer scans their QR code

// the secret code is in the link: checkout.html?token=abc123
var params = new URLSearchParams(window.location.search);
var token = params.get("token");


async function loadPayment() {
  var message = document.getElementById("message");

  if (token == null) {
    message.innerHTML = "This link is not complete. Please scan your QR code again.";
    return;
  }

  try {
    var data = await api("/api/checkout/" + token);
  } catch (error) {
    message.innerHTML = "Sorry, this payment link was not found or has expired. Please register again.";
    return;
  }

  // already proceeded before? then just show the result
  if (data.paymentStatus != "awaiting") {
    showSuccess(data);
    return;
  }

  document.getElementById("checkout-title").innerHTML = clean(data.eventTitle);
  document.getElementById("checkout-name").innerHTML = clean(data.name);
  document.getElementById("checkout-amount").innerHTML = feeText(data.amount);

  message.style.display = "none";
  document.getElementById("checkout-section").style.display = "block";
}


// the customer pressed "Proceed to pay"
async function proceedToPay() {
  var button = document.getElementById("checkout-btn");
  var errorBox = document.getElementById("checkout-error");

  errorBox.innerHTML = "";
  button.disabled = true;

  try {
    var data = await api("/api/checkout/" + token + "/proceed", "POST");
  } catch (error) {
    errorBox.innerHTML = error.message;
    button.disabled = false;
    return;
  }

  showSuccess(data);
}


function showSuccess(result) {
  var html = "<h3>Thank you, " + clean(result.name) + "!</h3>";
  html += "<p>You are registered for " + clean(result.eventTitle) + ".</p>";
  html += "<p><b>Your reference:</b> " + result.reference + "</p>";
  html += "<p><b>Amount:</b> " + feeText(result.amount) + "</p>";

  if (result.paymentStatus == "paid") {
    html += "<p>Your payment is confirmed.</p>";
  } else {
    html += "<p>Payment status: <b>waiting for confirmation</b>. Please keep this reference. The ward office staff will confirm your payment.</p>";
  }

  document.getElementById("message").style.display = "none";
  document.getElementById("checkout-section").style.display = "none";
  document.getElementById("success-section").innerHTML = html;
  document.getElementById("success-section").style.display = "block";
}


loadPayment();