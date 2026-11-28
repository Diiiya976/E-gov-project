// script.js - javascript for the public home page

// the events that are shown on the page (kept so the details popup can find them)
var loadedEvents = [];

// remembers which event the details popup is showing
var currentEventId = "";


// ---------- show notices ----------

async function showNotices() {
  var upcomingBox = document.getElementById("upcoming-notices");
  var pastBox = document.getElementById("past-notices");

  try {
    var list = await api("/api/notices");
  } catch (error) {
    upcomingBox.innerHTML = '<p class="empty">Could not load notices.</p>';
    return;
  }

  var upcomingHtml = "";
  var pastHtml = "";
  var t = today();

  for (var i = 0; i < list.length; i++) {
    var n = list[i];

    var fileLink = "";
    if (n.hasFile) {
      fileLink = clean(n.fileName) + ' - <a href="/api/notices/' + n.id + '/file">Download</a>';
    }

    if (n.date >= t) {
      // upcoming notice card
      upcomingHtml += '<div class="notice">';
      upcomingHtml += '<span class="tag">Notice</span>';
      upcomingHtml += '<span class="date">' + n.date + '</span>';
      upcomingHtml += '<h3>' + clean(n.title) + '</h3>';
      upcomingHtml += '<p>' + clean(n.description) + '</p>';
      if (fileLink != "") {
        upcomingHtml += '<div class="file">' + fileLink + '</div>';
      }
      upcomingHtml += '</div>';
    } else {
      // past notice table row
      pastHtml += '<tr>';
      pastHtml += '<td>' + n.date + '</td>';
      pastHtml += '<td><b>' + clean(n.title) + '</b><br>' + clean(n.description) + '</td>';
      pastHtml += '<td>' + fileLink + '</td>';
      pastHtml += '</tr>';
    }
  }

  if (upcomingHtml == "") {
    upcomingHtml = '<p class="empty">No upcoming notices right now.</p>';
  }

  if (pastHtml == "") {
    pastHtml = '<p class="empty">No past notices yet.</p>';
  } else {
    pastHtml = '<table><tr><th>Date</th><th>Notice</th><th>Attachment</th></tr>' + pastHtml + '</table>';
  }

  upcomingBox.innerHTML = upcomingHtml;
  pastBox.innerHTML = pastHtml;
}

function showUpcoming() {
  document.getElementById("upcoming-notices").style.display = "flex";
  document.getElementById("past-notices").style.display = "none";
  document.getElementById("notice-heading").innerHTML = "Active Circulars & Upcoming Ward Notices";

  document.getElementById("btn-upcoming").className = "tab-btn tab-active";
  document.getElementById("btn-past").className = "tab-btn";
}

function showPast() {
  document.getElementById("upcoming-notices").style.display = "none";
  document.getElementById("past-notices").style.display = "block";
  document.getElementById("notice-heading").innerHTML = "Past Gazette Archive";

  document.getElementById("btn-upcoming").className = "tab-btn";
  document.getElementById("btn-past").className = "tab-btn tab-active";
}


// ---------- show events ----------

async function showEvents() {
  var box = document.getElementById("event-list");

  try {
    loadedEvents = await api("/api/events");
  } catch (error) {
    box.innerHTML = '<p class="empty">Could not load events.</p>';
    return;
  }

  var html = "";

  for (var i = 0; i < loadedEvents.length; i++) {
    var ev = loadedEvents[i];

    var feeClass = "paid";
    if (Number(ev.fee) == 0) {
      feeClass = "free";
    }

    html += '<div class="event">';
    html += '<span class="tag">Training / Event</span>';
    html += '<span class="' + feeClass + '">' + feeText(ev.fee) + '</span>';
    html += '<h3>' + clean(ev.title) + '</h3>';
    html += '<p>' + clean(ev.description) + '</p>';
    html += '<div class="event-info">';
    html += '<p>Date: ' + timeText(ev.time) + '</p>';
    html += '<p>Register by: ' + ev.deadline + '</p>';
    html += '</div>';
    html += '<a class="btn" href="pay.html?event=' + ev.id + '">Register</a> ';
    html += '<button class="btn-light" onclick="openDetails(\'' + ev.id + '\')">Details</button>';
    html += '</div>';
  }

  if (html == "") {
    html = '<p class="empty">No events are open for registration right now.</p>';
  }

  box.innerHTML = html;
}


// ---------- event details popup ----------

function openDetails(id) {
  currentEventId = id;
  var ev = null;

  for (var i = 0; i < loadedEvents.length; i++) {
    if (loadedEvents[i].id == id) {
      ev = loadedEvents[i];
    }
  }

  if (ev == null) {
    return;
  }

  document.getElementById("details-title").innerHTML = clean(ev.title);
  document.getElementById("details-desc").innerHTML = clean(ev.description);
  document.getElementById("details-time").innerHTML = timeText(ev.time);
  document.getElementById("details-fee").innerHTML = feeText(ev.fee);
  document.getElementById("details-publish").innerHTML = ev.publishDate;
  document.getElementById("details-deadline").innerHTML = ev.deadline;

  document.getElementById("details-modal").style.display = "flex";
}

function closeDetails() {
  document.getElementById("details-modal").style.display = "none";
}

// "Register Now" button inside the details popup
function registerFromDetails() {
  window.location = "pay.html?event=" + currentEventId;
}


// ---------- in office popup ----------

function openOffice() {
  document.getElementById("office-modal").style.display = "flex";
}

function closeOffice() {
  document.getElementById("office-modal").style.display = "none";
}


// ---------- run when the page opens ----------

showNotices();
showEvents();
