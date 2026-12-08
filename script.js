const form = document.getElementById("letterForm");
const kindInput = document.getElementById("kind");
const toInput = document.getElementById("toName");
const fromInput = document.getElementById("fromName");
const messageInput = document.getElementById("message");
const themeInput = document.getElementById("theme");

const preview = document.getElementById("letterPreview");
const previewKind = document.getElementById("previewKind");
const previewTo = preview.querySelector("h3");
const previewMessage = preview.querySelector(".preview-message");
const previewFrom = preview.querySelector(".preview-from");

const sharePanel = document.getElementById("sharePanel");
const shareLink = document.getElementById("shareLink");
const qrBox = document.getElementById("qrcode");
const toast = document.getElementById("toast");

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2400);
}

function getLetterFromForm() {
  return {
    kind: kindInput.value,
    to: toInput.value.trim(),
    from: fromInput.value.trim(),
    message: messageInput.value.trim(),
    theme: themeInput.value
  };
}

function renderLetter(letter) {
  preview.className = `letter-preview theme-${letter.theme || "rose"}`;
  previewKind.textContent = letter.kind || "Хайрын захиа";
  previewTo.textContent = letter.to || "Хайртдаа";
  previewMessage.textContent = letter.message || "Таны сэтгэлийн үг энд харагдана...";
  previewFrom.innerHTML = "";
  const safeText = document.createTextNode(letter.from || "Таны нэр");
  previewFrom.append("Хайраар, ", safeText, " ");
  const heart = document.createElement("span");
  heart.textContent = "♡";
  previewFrom.appendChild(heart);
}

function encodeLetter(letter) {
  const bytes = new TextEncoder().encode(JSON.stringify(letter));
  let binary = "";
  bytes.forEach(byte => binary += String.fromCharCode(byte));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeLetter(encoded) {
  const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - base64.length % 4) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function createShareUrl(letter) {
  return `${window.location.origin}${window.location.pathname}#letter=${encodeLetter(letter)}`;
}

function makeQr(url) {
  qrBox.innerHTML = "";
  if (typeof QRCode === "undefined") {
    qrBox.textContent = "QR кодын сан ачаалсангүй. Интернэтээ шалгаад дахин оролдоно уу.";
    return;
  }
  new QRCode(qrBox, {
    text: url,
    width: 170,
    height: 170,
    colorDark: "#421d2c",
    colorLight: "#ffffff",
    correctLevel: QRCode.CorrectLevel.M
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const letter = getLetterFromForm();
  renderLetter(letter);

  // Хуваалцах холбоос нь захианы мэдээллийг URL hash-д кодлон агуулна.
  // Иймээс энэ демо хувилбарт тусдаа сервер/өгөгдлийн сан шаардахгүй.
  const url = createShareUrl(letter);
  shareLink.value = url;
  sharePanel.hidden = false;
  makeQr(url);

  // Энэ төхөөрөмж дээр хамгийн сүүлд үүсгэсэн захиаг хадгална.
  try {
    localStorage.setItem("loveLetterLast", JSON.stringify(letter));
  } catch (error) {
    console.warn("Захиа хадгалах боломжгүй байна:", error);
  }
  sharePanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

document.getElementById("copyLink").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(shareLink.value);
    showToast("Холбоос хуулагдлаа!");
  } catch {
    shareLink.select();
    document.execCommand("copy");
    showToast("Холбоос хуулагдлаа!");
  }
});

document.getElementById("downloadQr").addEventListener("click", () => {
  const canvas = qrBox.querySelector("canvas");
  const image = qrBox.querySelector("img");
  let dataUrl = "";
  if (canvas) dataUrl = canvas.toDataURL("image/png");
  else if (image) dataUrl = image.src;

  if (!dataUrl) {
    showToast("Эхлээд захиа үүсгээд QR кодоо гаргана уу.");
    return;
  }
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = "love-letter-qr.png";
  link.click();
});

function openSharedLetter() {
  const match = window.location.hash.match(/(?:^#|&)letter=([^&]+)/);
  if (!match) return;

  try {
    const letter = decodeLetter(match[1]);
    if (!letter || typeof letter.message !== "string") throw new Error("Invalid letter");
    renderLetter(letter);
    form.hidden = true;
    sharePanel.hidden = true;

    const creatorTitle = document.querySelector("#create .section-heading h2");
    creatorTitle.textContent = "Танд зориулсан захиа";
    document.querySelector("#create .section-heading .eyebrow").textContent = "LOVE LETTER";
    document.querySelector("#create .section-heading > p:last-child").textContent =
      "Энэ захиаг танд зориулан илгээжээ. ♡";
    document.querySelector("#create").scrollIntoView({ behavior: "smooth" });
  } catch (error) {
    console.error(error);
    showToast("Захианы холбоос буруу эсвэл гэмтсэн байна.");
  }
}

// Хуудас ачаалахад өмнө хадгалсан захианы жишээг урьдчилан харуулна.
try {
  const saved = localStorage.getItem("loveLetterLast");
  if (saved) renderLetter(JSON.parse(saved));
} catch (error) {
  console.warn("Өмнөх захиаг уншиж чадсангүй:", error);
}

openSharedLetter();
