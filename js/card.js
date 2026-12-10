const cardForm = document.getElementById("card-form");
const member = currentUser();

function show(id = "", value = "", fallback = "") {
  document.getElementById(id).textContent = value.trim() || fallback;
}

function updateCard() {
  show("c-name", document.getElementById("card-name").value, "Your Name");
  show("c-id", document.getElementById("card-id").value, "\u2014");
  show("c-cat", document.getElementById("card-cat").value, "");
  show("c-plan", document.getElementById("card-plan").value, "");
  show("c-emg", document.getElementById("card-emg").value, "\u2014");

  const date = document.getElementById("card-date").value;
  document.getElementById("c-date").textContent = date ? niceDate(date) : "\u2014";

  const qrBox = document.getElementById("c-qr");
  qrBox.innerHTML = "";
  if (typeof QRCode !== "undefined") {
    new QRCode(qrBox, {
      text: "StageFitness|" + document.getElementById("card-name").value + "|" +
            document.getElementById("card-id").value + "|" +
            document.getElementById("card-plan").value + "|" + date,
      width: 128,
      height: 128
    });
  }
}

if (cardForm && member) {
  const status = passStatus(member);
  const cardArea = document.querySelector(".two-col");
  const lockedBox = document.getElementById("card-locked");

  if (status.state !== "active") {
    cardArea.hidden = true;
    lockedBox.hidden = false;
    document.getElementById("locked-text").textContent = status.state === "expired"
      ? "Your membership expired on " + niceDate(status.until) +
        ". You cannot enter the gym or print a card until you renew."
      : "You have not paid yet. You cannot enter the gym without a valid card, " +
        "and you can only print one after paying.";
  } else {
    document.getElementById("card-name").value = member.name;
    document.getElementById("card-id").value = member.regno;
    document.getElementById("card-cat").value = member.category;
    document.getElementById("card-plan").value = status.payment.plan;
    document.getElementById("card-date").value = status.until;
    document.getElementById("card-emg").value = "";

    ["card-name", "card-id", "card-date"].forEach(function (id) {
      document.getElementById(id).readOnly = true;
    });
    ["card-cat", "card-plan"].forEach(function (id) {
      document.getElementById(id).disabled = true;
    });

    cardForm.addEventListener("input", updateCard);
    document.getElementById("print-btn").addEventListener("click", function () {
      window.print();
    });
    updateCard();
  }
}

const photoInput = document.getElementById("card-photo");
if (photoInput) {
  photoInput.addEventListener("change", function () {
    const file = photoInput.files[0];
    if (!file) { return; }
    const reader = new FileReader();
    reader.onload = function () {
      const img = document.getElementById("c-photo");
      img.src = reader.result;
      img.hidden = false;
      document.getElementById("c-photo-ph").hidden = true;
    };
    reader.readAsDataURL(file);
  });
}