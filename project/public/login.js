// login.js - staff login (the password is checked by the server)

async function login() {
  var button = document.getElementById("login-btn");
  var errorBox = document.getElementById("error");

  errorBox.innerHTML = "";
  button.disabled = true;

  var details = {
    email: document.getElementById("email").value,
    password: document.getElementById("password").value
  };

  try {
    await api("/api/login", "POST", details);
    window.location = "dashboard.html";
  } catch (error) {
    var message = error.message;

    // no status means the server could not be reached at all
    if (error.status == undefined) {
      message = "Could not reach the server. Please check that it is running.";
    }

    // show the message under the form, clear the password and let them try again
    errorBox.innerHTML = message;
    document.getElementById("password").value = "";
    button.disabled = false;

    // and show a popup too
    alert(message);
  }
}
