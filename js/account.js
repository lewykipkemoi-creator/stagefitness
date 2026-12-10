const authForms = document.getElementById("auth-forms");
const dashboard = document.getElementById("dashboard");
const authMessage = document.getElementById("auth-message");

function showMessage(text = "", good = false) {
  authMessage.textContent = text;
  authMessage.className = good ? "form-message" : "form-message error";
  authMessage.hidden = false;
}

function showDashboard() {
  const user = currentUser();
  authForms.hidden = Boolean(user);
  dashboard.hidden = !user;
  if (!user) {
    return;
  }

  document.getElementById("dash-name").textContent = user.name;
  document.getElementById("dash-details").textContent =
    user.email + " | " + user.phone + " | " + user.regno + " | " + user.category;

  const status = passStatus(user);
  const box = document.getElementById("pass-status");
  box.className = "form-message";
  if (status.state === "active") {
    box.textContent = "Active: " + status.payment.plan + " membership valid until " +
      niceDate(status.until) + ". You can enter the gym with your printed card.";
  } else if (status.state === "expired") {
    box.className = "form-message error";
    box.textContent = "Expired on " + niceDate(status.until) +
      ". You cannot enter the gym until you renew and print a new card.";
  } else {
    box.className = "form-message error";
    box.textContent = "No active membership yet. Pay first, then print your gym card.";
  }

  const list = document.getElementById("account-history");
  list.innerHTML = "";
  (user.payments || []).forEach(function (item) {
    const row = document.createElement("li");
    row.textContent = niceDate(item.paidOn) + " | " + item.plan + " | " + money(item.amount) +
      " | valid until " + niceDate(item.validUntil);
    list.appendChild(row);
  });
  document.getElementById("account-empty").hidden = list.children.length > 0;
}

function goNext() {
  const next = new URLSearchParams(window.location.search).get("next");
  if (PROTECTED_PAGES.includes(next)) {
    window.location.href = next;
  } else {
    window.location.reload();
  }
}

document.getElementById("signup-form").addEventListener("submit", async function (event) {
  event.preventDefault();
  const email = document.getElementById("su-email").value.trim().toLowerCase();
  const password = document.getElementById("su-pass").value;

  if (password !== document.getElementById("su-pass2").value) {
    showMessage("The two passwords do not match.");
    return;
  }
  if (readUsers()[email]) {
    showMessage("An account with this email already exists. Please log in.");
    return;
  }

  saveUser({
    name: document.getElementById("su-name").value.trim(),
    email: email,
    phone: document.getElementById("su-phone").value,
    regno: document.getElementById("su-regno").value.trim(),
    category: document.getElementById("su-cat").value,
    hash: await hashText(email + ":" + password),
    payments: []
  });
  logIn(email);
  goNext();
});

document.getElementById("login-form").addEventListener("submit", async function (event) {
  event.preventDefault();
  const email = document.getElementById("li-email").value.trim().toLowerCase();
  const user = readUsers()[email];
  const hash = await hashText(email + ":" + document.getElementById("li-pass").value);

  if (!user || user.hash !== hash) {
    showMessage("Wrong email or password.");
    return;
  }
  logIn(email);
  goNext();
});

document.getElementById("logout-btn").addEventListener("click", function () {
  logOut();
  window.location.href = "index.html";
});

showDashboard();