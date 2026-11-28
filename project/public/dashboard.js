// dashboard.js - javascript for the staff dashboard
// all information comes from the server (and the database) using api()

// the information currently shown (loaded from the server)
var allEvents = [];
var allNotices = [];


// if the server says we are not logged in, go to the login page
function showError(error) {
  if (error.status == 401) {
    window.location = "login.html";
    return;
  }
  alert(error.message);
}

async function logout() {
  await api("/api/logout", "POST");
  window.location = "login.html";
}


// ---------- menu tabs ----------

var tabs = ["overview", "notice", "event", "participants", "office"];

function showTab(name) {
  for (var i = 0; i < tabs.length; i++) {
    document.getElementById("tab-" + tabs[i]).style.display = "none";
    document.getElementById("btn-" + tabs[i]).className = "side-btn";
  }

  document.getElementById("tab-" + name).style.display = "block";
  document.getElementById("btn-" + name).className = "side-btn side-active";
}


// ---------- overview ----------

function showOverview() {
  var openCount = 0;
  var peopleCount = 0;
  var html = "";

  for (var i = 0; i < allEvents.length; i++) {
    var ev = allEvents[i];
    peopleCount += ev.participantCount;

    if (ev.status != "Open") {
      continue;
    }

    openCount++;
    html += '<tr>';
    html += '<td>' + clean(ev.title) + '</td>';
    html += '<td>' + timeText(ev.time) + '</td>';
    html += '<td>' + ev.deadline + '</td>';
    html += '<td>' + feeText(ev.fee) + '</td>';
    html += '<td>' + ev.participantCount + '</td>';
    html += '<td>';
    html += '<button class="btn-light" onclick="viewParticipants(\'' + ev.id + '\')">View participants</button>';
    html += '</td>';
    html += '</tr>';
  }

  if (html == "") {
    html = '<p class="empty">No events are open right now. Create one in the "Create Event" tab.</p>';
  } else {
    html = '<h3>Current open events</h3><table><tr><th>Event</th><th>Date &amp; Time</th><th>Deadline</th><th>Fee</th><th>Participants</th><th></th></tr>' + html + '</table>';
  }

  document.getElementById("open-events").innerHTML = html;
  document.getElementById("count-events").innerHTML = openCount;
  document.getElementById("count-notices").innerHTML = allNotices.length;
  document.getElementById("count-people").innerHTML = peopleCount;
}

// button in the overview table
function viewParticipants(id) {
  document.getElementById("participant-event").value = id;
  showParticipants();
  showTab("participants");
}


// ---------- publish notice ----------

async function publishNotice() {
  var file = document.getElementById("notice-file").files[0];

  if (file != undefined && file.size > 5000000) {
    alert("The PDF is too big. Maximum size is 5MB.");
    return;
  }

  // FormData is used because we are sending a file
  var formData = new FormData();
  formData.append("title", document.getElementById("notice-title").value);
  formData.append("description", document.getElementById("notice-desc").value);
  formData.append("date", document.getElementById("notice-date").value);
  if (file != undefined) {
    formData.append("file", file);
  }

  try {
    var response = await fetch("/api/admin/notices", { method: "POST", body: formData });
    var data = await response.json();

    if (response.ok == false) {
      var error = new Error(data.message);
      error.status = response.status;
      throw error;
    }
  } catch (error) {
    showError(error);
    return;
  }

  document.getElementById("notice-form").reset();
  document.getElementById("notice-date").value = today();
  alert("Notice published!");
  refreshAll();

}

function showNoticeList() {
  var html = "";

  for (var i = 0; i < allNotices.length; i++) {
    var n = allNotices[i];

    var file = "-";
    if (n.hasFile) {
      file = '<a href="/api/notices/' + n.id + '/file">' + clean(n.fileName) + '</a>';
    }

    html += '<tr>';
    html += '<td>' + n.date + '</td>';
    html += '<td>' + clean(n.title) + '</td>';
    html += '<td>' + file + '</td>';
    html += '<td><button class="btn-delete" onclick="deleteNotice(\'' + n.id + '\')">Delete</button></td>';
    html += '</tr>';
  }

  if (html == "") {
    html = '<p class="empty">No notices published yet.</p>';
  } else {
    html = '<h3>Published notices</h3><table><tr><th>Date</th><th>Title</th><th>PDF</th><th></th></tr>' + html + '</table>';
  }

  document.getElementById("notice-list").innerHTML = html;
}

async function deleteNotice(id) {
  if (confirm("Delete this notice?") == false) {
    return;
  }

  try {
    await api("/api/admin/notices/" + id, "DELETE");
  } catch (error) {
    showError(error);
    return;
  }

  refreshAll();
}


// ---------- create event ----------

// (not called createEvent, because the browser already has document.createEvent)
async function saveEvent() {
  var ev = {
    title: document.getElementById("ev-title").value,
    description: document.getElementById("ev-desc").value,
    time: document.getElementById("ev-time").value,
    fee: document.getElementById("ev-fee").value,
    publishDate: document.getElementById("ev-publish").value,
    deadline: document.getElementById("ev-deadline").value
  };

  // some quick checks (the server checks again)
  if (ev.deadline < ev.publishDate) {
    alert("The deadline cannot be before the publishing date.");
    return;
  }

  // time looks like 2026-12-01T10:00, the first 10 letters are the date
  if (ev.deadline > ev.time.substring(0, 10)) {
    alert("The deadline cannot be after the event date.");
    return;
  }

  try {
    await api("/api/admin/events", "POST", ev);
  } catch (error) {
    showError(error);
    return;
  }

  document.getElementById("event-form").reset();
  document.getElementById("ev-publish").value = today();

  alert("Event created! It will show on the home page from the publishing date.");
  refreshAll();

}

function showEventTable() {
  var html = "";

  for (var i = 0; i < allEvents.length; i++) {
    var ev = allEvents[i];

    html += '<tr>';
    html += '<td>' + clean(ev.title) + '</td>';
    html += '<td>' + timeText(ev.time) + '</td>';
    html += '<td>' + feeText(ev.fee) + '</td>';
    html += '<td>' + ev.publishDate + '</td>';
    html += '<td>' + ev.deadline + '</td>';
    html += '<td class="status-' + ev.status.toLowerCase() + '">' + ev.status + '</td>';
    html += '<td>' + ev.participantCount + '</td>';
    html += '<td>';
    html += '<button class="btn-delete" onclick="deleteEvent(\'' + ev.id + '\')">Delete</button>';
    html += '</td>';
    html += '</tr>';
  }

  if (html == "") {
    html = '<p class="empty">No events created yet.</p>';
  } else {
    html = '<h3>All events</h3><table><tr><th>Event</th><th>Date &amp; Time</th><th>Fee</th><th>Published</th><th>Deadline</th><th>Status</th><th>People</th><th></th></tr>' + html + '</table>';
  }

  document.getElementById("event-table").innerHTML = html;
}

async function deleteEvent(id) {
  if (confirm("Delete this event and all its participants?") == false) {
    return;
  }

  try {
    await api("/api/admin/events/" + id, "DELETE");
  } catch (error) {
    showError(error);
    return;
  }

  refreshAll();
}


// ---------- event drop-downs ----------

// fills a <select> with events. If onlyOpen is true, only open events are listed
function fillEventSelect(selectId, onlyOpen) {
  var select = document.getElementById(selectId);
  var oldValue = select.value;
  var html = "";

  for (var i = 0; i < allEvents.length; i++) {
    var ev = allEvents[i];

    if (onlyOpen == true && ev.status != "Open") {
      continue;
    }

    html += '<option value="' + ev.id + '">' + clean(ev.title) + ' (' + ev.status + ')</option>';
  }

  if (html == "") {
    html = '<option value="">No events available</option>';
  }

  select.innerHTML = html;
  select.value = oldValue;
}


// ---------- participants list ----------

async function showParticipants() {
  var eventId = document.getElementById("participant-event").value;
  var box = document.getElementById("participant-table");

  if (eventId == "") {
    box.innerHTML = '<p class="empty">No event selected.</p>';
    return;
  }

  try {
    var people = await api("/api/admin/events/" + eventId + "/participants");
  } catch (error) {
    showError(error);
    return;
  }

  if (people.length == 0) {
    box.innerHTML = '<p class="empty">Nobody has registered for this event yet.</p>';
    return;
  }

  var html = "";

  for (var i = 0; i < people.length; i++) {
    var p = people[i];

    var action = "";
    if (p.paymentStatus == "pending") {
      action = '<button class="btn-light" onclick="markPaid(\'' + p.id + '\')">Mark as paid</button>';
    }

    html += '<tr>';
    html += '<td>' + (i + 1) + '</td>';
    html += '<td>' + clean(p.name) + '</td>';
    html += '<td>' + clean(p.phone) + '</td>';
    html += '<td>' + clean(p.email) + '</td>';
    html += '<td>' + clean(p.address) + '</td>';
    html += '<td>' + clean(p.gender) + '</td>';
    html += '<td>' + p.method + '</td>';
    html += '<td>' + feeText(p.amount) + '</td>';
    html += '<td class="status-' + p.paymentStatus + '">' + p.paymentStatus + '</td>';
    html += '<td>' + p.reference + '</td>';
    html += '<td>' + action + '</td>';
    html += '</tr>';
  }

  html = '<h3>' + people.length + ' participant(s)</h3><table><tr><th>#</th><th>Name</th><th>Phone</th><th>Email</th><th>Address</th><th>Gender</th><th>Registered</th><th>Amount</th><th>Payment</th><th>Reference</th><th></th></tr>' + html + '</table>';
  box.innerHTML = html;
}

async function markPaid(id) {
  if (confirm("Confirm that this payment was received?") == false) {
    return;
  }

  try {
    await api("/api/admin/participants/" + id + "/paid", "PATCH");
  } catch (error) {
    showError(error);
    return;
  }

  refreshAll();
}


// ---------- in-office registration ----------

// shows the fee of the chosen event and hides the payment box for free events
function updateOfficeFee() {
  var id = document.getElementById("office-event").value;
  var ev = null;

  for (var i = 0; i < allEvents.length; i++) {
    if (allEvents[i].id == id) {
      ev = allEvents[i];
    }
  }

  if (ev == null) {
    document.getElementById("office-fee").innerHTML = "-";
    document.getElementById("office-payment-box").style.display = "none";
    return;
  }

  document.getElementById("office-fee").innerHTML = feeText(ev.fee);

  if (Number(ev.fee) == 0) {
    document.getElementById("office-payment-box").style.display = "none";
  } else {
    document.getElementById("office-payment-box").style.display = "block";
  }
}

async function registerInOffice() {
  var eventId = document.getElementById("office-event").value;

  if (eventId == "") {
    alert("Please choose an event.");
    return;
  }

  var person = {
    name: document.getElementById("office-name").value,
    phone: document.getElementById("office-phone").value,
    email: document.getElementById("office-email").value,
    address: document.getElementById("office-address").value,
    gender: document.getElementById("office-gender").value,
    payment: "paid"
  };

  // for paid events, staff choose if the cash was received
  if (document.getElementById("office-payment").value == "Not paid yet") {
    person.payment = "pending";
  }

  try {
    var saved = await api("/api/admin/events/" + eventId + "/participants", "POST", person);
  } catch (error) {
    showError(error);
    return;
  }

  var message = "Registered successfully.";
  if (saved.paymentStatus == "paid") {
    message += "\nWrite " + saved.reference + " on the paper receipt.";
  }
  alert(message);

  document.getElementById("office-form").reset();
  await refreshAll();

}


// ---------- refresh everything ----------

async function refreshAll() {
  try {
    allEvents = await api("/api/admin/events");
    allNotices = await api("/api/notices");
  } catch (error) {
    showError(error);
    return;
  }

  showOverview();
  showNoticeList();
  showEventTable();
  fillEventSelect("participant-event", false);
  fillEventSelect("office-event", true);
  showParticipants();
  updateOfficeFee();
}


// ---------- run when the page opens ----------

// default dates in the forms
document.getElementById("notice-date").value = today();
document.getElementById("ev-publish").value = today();

// refreshAll sends us to the login page if we are not logged in
refreshAll();