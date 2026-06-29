const statusEl = document.getElementById("status");
const insertToggle = document.getElementById("insert-directly");
const buttons = document.querySelectorAll(".choice");

chrome.storage.local.get({ insertDirectly: false }, ({ insertDirectly }) => {
  insertToggle.checked = insertDirectly;
});

insertToggle.addEventListener("change", () => {
  chrome.storage.local.set({ insertDirectly: insertToggle.checked });
});

async function tryInsertChar(char) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return false;

  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: (text) => {
        const el = document.activeElement;
        if (!el) return false;

        if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
          if (el.readOnly || el.disabled) return false;
          const start = el.selectionStart ?? el.value.length;
          const end = el.selectionEnd ?? el.value.length;
          el.value = el.value.slice(0, start) + text + el.value.slice(end);
          const pos = start + text.length;
          el.selectionStart = pos;
          el.selectionEnd = pos;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          return true;
        }

        if (el.isContentEditable) {
          return document.execCommand("insertText", false, text);
        }

        return false;
      },
      args: [char],
    });

    return results.some((r) => r.result === true);
  } catch {
    return false;
  }
}

async function copyToClipboard(char, button, fallbackMessage) {
  await navigator.clipboard.writeText(char);
  buttons.forEach((btn) => btn.classList.remove("copied"));
  button.classList.add("copied");
  statusEl.textContent = fallbackMessage ?? `Copied ${char}`;
}

async function handleCharClick(char, button) {
  statusEl.textContent = "";
  statusEl.classList.remove("error");

  const { insertDirectly } = await chrome.storage.local.get({ insertDirectly: false });

  if (insertDirectly) {
    const inserted = await tryInsertChar(char);
    if (inserted) {
      buttons.forEach((btn) => btn.classList.remove("copied"));
      button.classList.add("copied");
      statusEl.textContent = `Inserted ${char}`;
      return;
    }
  }

  try {
    const message = insertDirectly ? `Copied ${char} (no active field)` : undefined;
    await copyToClipboard(char, button, message);
  } catch {
    statusEl.textContent = "Could not copy. Try again.";
    statusEl.classList.add("error");
  }
}

buttons.forEach((button) => {
  button.addEventListener("click", () => {
    handleCharClick(button.dataset.char, button);
  });
});
