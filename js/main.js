const WHATSAPP_NUMBER = "254740456310";
const FORM_ENDPOINT = "";
const MPESA_TILL = "3543824";
const MPESA_NAME = "StageFitness";
const DURATIONS = { Daily: 1, Monthly: 30, Semester: 120 };
const PROTECTED_PAGES = ["membership.html", "payment.html", "card.html"];
const page = window.location.pathname.split("/").pop() || "index.html";

function readUsers() {
  try {
    return JSON.parse(localStorage.getItem("sf-users")) || {};
  } catch (error) {
    return {};
  }
}

function writeUsers(users = {}) {
  try {
    localStorage.setItem("sf-users", JSON.stringify(users));
  } catch (error) {
    return;
  }
}

function currentUser() {
  try {
    return readUsers()[localStorage.getItem("sf-session")] || null;
  } catch (error) {
    return null;
  }
}

function saveUser(user = {}) {
  const users = readUsers();
  users[user.email] = user;
  writeUsers(users);
}

function logIn(email = "") {
  try {
    localStorage.setItem("sf-session", email);
  } catch (error) {
    return;
  }
}

function logOut() {
  try {
    localStorage.removeItem("sf-session");
  } catch (error) {
    return;
  }
}

async function hashText(text = "") {
  if (window.crypto && window.crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const buffer = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(buffer)).map(function (byte) {
      return byte.toString(16).padStart(2, "0");
    }).join("");
  }
  let hash = 5381;
  for (let i = 0; i < text.length; i++) {
    hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
  }
  return "x" + hash.toString(16);
}

function dateText(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

function todayText() {
  return dateText(new Date());
}

function addDays(start = "", days = 0) {
  const date = new Date(start + "T00:00:00");
  date.setDate(date.getDate() + days);
  return dateText(date);
}

function niceDate(text = "") {
  return new Date(text + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric"
  });
}

function money(amount = 0) {
  return "KSh " + amount.toLocaleString("en-US");
}

function passStatus(user = {}) {
  const payments = user.payments || [];
  if (payments.length === 0) {
    return { state: "none" };
  }
  let latest = payments[0];
  payments.forEach(function (item) {
    if (item.validUntil > latest.validUntil) {
      latest = item;
    }
  });
  const state = latest.validUntil >= todayText() ? "active" : "expired";
  return { state: state, payment: latest, until: latest.validUntil };
}

const loggedUser = currentUser();

if (PROTECTED_PAGES.includes(page) && !loggedUser) {
  window.location.replace("account.html?next=" + page);
}

document.querySelectorAll("[data-whatsapp]").forEach(function (link) {
  link.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(link.dataset.whatsapp);
});

const yearSpan = document.getElementById("year");

if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear();
}

const menuButton = document.getElementById("menu-toggle");
const navLinks = document.getElementById("nav-links");

if (menuButton && navLinks) {
  menuButton.addEventListener("click", function () {
    navLinks.classList.toggle("open");
    const isOpen = navLinks.classList.contains("open");
    menuButton.setAttribute("aria-expanded", isOpen);
  });
}

if (navLinks) {
  const item = document.createElement("li");
  const link = document.createElement("a");
  link.href = "account.html";
  link.textContent = loggedUser ? "My Account" : "Log in";
  if (page === "account.html") {
    link.className = "active";
    link.setAttribute("aria-current", "page");
  }
  item.appendChild(link);
  navLinks.appendChild(item);
}

const greeting = document.getElementById("greeting");

if (greeting) {
  const hour = new Date().getHours();
  let message;

  if (hour < 12) {
    message = "Good morning";
  } else if (hour < 17) {
    message = "Good afternoon";
  } else {
    message = "Good evening";
  }

  greeting.textContent = message + ", Comrade! Ready to train?";
}

const joinForm = document.getElementById("join-form");

function fillMemberDetails() {
  if (!joinForm || !loggedUser) {
    return;
  }
  document.getElementById("fullname").value = loggedUser.name;
  document.getElementById("regno").value = loggedUser.regno;
  document.getElementById("email").value = loggedUser.email;
  document.getElementById("phone").value = loggedUser.phone;
  document.getElementById("category").value = loggedUser.category;
}

if (joinForm) {
  fillMemberDetails();

  joinForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const name = document.getElementById("fullname").value;
    const plan = joinForm.querySelector('input[name="plan"]:checked').value;
    const formMessage = document.getElementById("form-message");

    const phone = document.getElementById("phone").value;
    const regno = document.getElementById("regno").value;
    const category = document.getElementById("category").value;

    if (loggedUser) {
      loggedUser.membership = { plan: plan, category: category, savedOn: todayText() };
      saveUser(loggedUser);
    }

    formMessage.textContent = "Thank you, " + name + "! Your " + plan +
      " membership request has been received. Pay with M-Pesa to activate it, then print your gym card. ";
    formMessage.hidden = false;

    const payLink = document.createElement("a");
    payLink.className = "btn";
    payLink.href = "payment.html?plan=" + encodeURIComponent(plan);
    payLink.textContent = "Pay with M-Pesa";

    const wa = document.createElement("a");
    wa.className = "btn btn-whatsapp";
    wa.target = "_blank";
    wa.rel = "noopener";
    wa.textContent = "Send my details on WhatsApp";
    wa.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(
      "Hello StageFitness, I want to join.\nName: " + name + "\nReg no: " + regno +
      "\nPhone: " + phone + "\nPlan: " + plan);
    formMessage.appendChild(document.createElement("br"));
    formMessage.appendChild(payLink);
    formMessage.appendChild(document.createTextNode(" "));
    formMessage.appendChild(wa);

    if (FORM_ENDPOINT) {
      fetch(FORM_ENDPOINT, {
        method: "POST",
        body: new FormData(joinForm),
        headers: { Accept: "application/json" }
      });
    }

    joinForm.reset();
    fillMemberDetails();
  });
}