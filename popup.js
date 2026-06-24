const statusEl = document.getElementById("status");
const buttons = document.querySelectorAll(".choice");

async function copyChar(char, button) {
  statusEl.textContent = "";
  statusEl.classList.remove("error");

  try {
    await navigator.clipboard.writeText(char);
    buttons.forEach((btn) => btn.classList.remove("copied"));
    button.classList.add("copied");
    statusEl.textContent = `Copied ${char}`;
  } catch {
    statusEl.textContent = "Could not copy. Try again.";
    statusEl.classList.add("error");
  }
}

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    copyChar(button.dataset.char, button);
  });
});
