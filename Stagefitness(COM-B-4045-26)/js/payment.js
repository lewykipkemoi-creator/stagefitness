const FEES = {
  Student: { Daily: 100, Monthly: 1000, Semester: 3500 },
  Staff: { Daily: 200, Monthly: 2000, Semester: 7000 },
  Community: { Daily: 300, Monthly: 3000, Semester: 10000 }
};

document.querySelectorAll("[data-till]").forEach(function (item) {
  item.textContent = MPESA_TILL;
});
document.querySelectorAll("[data-mpesa-name]").forEach(function (item) {
  item.textContent = MPESA_NAME;
});

const payForm = document.getElementById("pay-form");
const member = currentUser();

if (payForm && member) {
  const nameBox = document.getElementById("pay-name");
  const phoneBox = document.getElementById("pay-phone");
  const catSelect = document.getElementById("pay-cat");
  const planSelect = document.getElementById("pay-plan");
  const amountBox = document.getElementById("pay-amount");
  const codeBox = document.getElementById("pay-code");
  const stepAmount = document.getElementById("step-amount");
  const receipt = document.getElementById("receipt");
  const historyList = document.getElementById("pay-history");
  const historyEmpty = document.getElementById("history-empty");

  function currentAmount() {
    return FEES[catSelect.value][planSelect.value];
  }

  function updateAmount() {
    const text = money(currentAmount());
    amountBox.value = text;
    stepAmount.textContent = text;
  }

  function renderHistory() {
    const list = member.payments || [];
    historyList.innerHTML = "";
    historyEmpty.hidden = list.length > 0;
    list.forEach(function (item) {
      const row = document.createElement("li");
      row.textContent = niceDate(item.paidOn) + " | " + item.plan + " | " + money(item.amount) +
        " | code " + item.code + " | valid until " + niceDate(item.validUntil);
      historyList.appendChild(row);
    });
  }

  function codeAlreadyUsed(code = "") {
    return Object.values(readUsers()).some(function (user) {
      return (user.payments || []).some(function (item) {
        return item.code === code;
      });
    });
  }

  nameBox.value = member.name;
  nameBox.readOnly = true;
  phoneBox.value = member.phone;
  catSelect.value = member.category;
  catSelect.disabled = true;

  const wanted = new URLSearchParams(window.location.search).get("plan");
  if (["Daily", "Monthly", "Semester"].includes(wanted)) {
    planSelect.value = wanted;
  }

  planSelect.addEventListener("change", updateAmount);
  codeBox.addEventListener("input", function () {
    codeBox.value = codeBox.value.toUpperCase();
    codeBox.setCustomValidity("");
  });

  payForm.addEventListener("submit", function (event) {
    event.preventDefault();
    const code = codeBox.value.toUpperCase();

    if (codeAlreadyUsed(code)) {
      codeBox.setCustomValidity("This M-Pesa code has already been used.");
      codeBox.reportValidity();
      return;
    }

    const status = passStatus(member);
    const startDate = status.state === "active" ? addDays(status.until, 1) : todayText();
    const entry = {
      phone: phoneBox.value,
      category: member.category,
      plan: planSelect.value,
      amount: currentAmount(),
      code: code,
      paidOn: todayText(),
      validFrom: startDate,
      validUntil: addDays(startDate, DURATIONS[planSelect.value] - 1)
    };

    member.payments = [entry].concat(member.payments || []).slice(0, 20);
    saveUser(member);

    document.getElementById("r-name").textContent = member.name;
    document.getElementById("r-phone").textContent = entry.phone;
    document.getElementById("r-plan").textContent = entry.plan + " (" + entry.category + ")";
    document.getElementById("r-amount").textContent = money(entry.amount);
    document.getElementById("r-code").textContent = entry.code;
    document.getElementById("r-date").textContent = niceDate(entry.paidOn);
    document.getElementById("r-until").textContent = niceDate(entry.validUntil);
    document.getElementById("r-wa").href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(
      "Hello StageFitness, I have paid via M-Pesa.\nName: " + member.name + "\nPhone: " + entry.phone +
      "\nPlan: " + entry.plan + "\nAmount: " + money(entry.amount) + "\nCode: " + entry.code +
      "\nValid until: " + niceDate(entry.validUntil));
    receipt.hidden = false;
    receipt.scrollIntoView({ behavior: "smooth", block: "start" });
    renderHistory();

    if (FORM_ENDPOINT) {
      fetch(FORM_ENDPOINT, {
        method: "POST",
        body: new FormData(payForm),
        headers: { Accept: "application/json" }
      });
    }
  });

  document.getElementById("r-print").addEventListener("click", function () {
    window.print();
  });

  updateAmount();
  renderHistory();
}