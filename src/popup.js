document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("filterForm");
  const saveButton = document.getElementById("saveButton");

  if (!form || !saveButton) {
    console.error("Не удалось найти необходимые элементы формы");
    return;
  }

  // Загружаем сохраненные настройки
  chrome.storage.sync.get(["filterCountries"], (data) => {
    if (chrome.runtime.lastError) {
      console.error("Ошибка при загрузке настроек:", chrome.runtime.lastError);
      return;
    }

    const savedCountries = Array.isArray(data.filterCountries) ? data.filterCountries : [];

    if (savedCountries.length === 0) {
      const defaultSelected = Array.from(form.elements["country"])
        .filter((checkbox) => checkbox && checkbox.checked)
        .map((checkbox) => checkbox.value);

      chrome.storage.sync.set({ filterCountries: defaultSelected }, () => {
        if (chrome.runtime.lastError) {
          console.error("Ошибка при сохранении настроек по умолчанию:", chrome.runtime.lastError);
        }
      });
    } else {
      form.elements["country"].forEach((checkbox) => {
        if (checkbox) {
          checkbox.checked = savedCountries.includes(checkbox.value);
        }
      });
    }
  });

  // Сохраняем настройки и перезагружаем страницу
  saveButton.addEventListener("click", () => {
    const selectedCountries = Array.from(form.elements["country"])
      .filter((checkbox) => checkbox && checkbox.checked)
      .map((checkbox) => checkbox.value);

    chrome.storage.sync.set({ filterCountries: selectedCountries }, () => {
      if (chrome.runtime.lastError) {
        console.error("Ошибка при сохранении настроек:", chrome.runtime.lastError);
        return;
      }
      
      chrome.runtime.sendMessage({ action: "reloadPage" }, (response) => {
        if (chrome.runtime.lastError) {
          console.error("Ошибка при отправке сообщения:", chrome.runtime.lastError);
        }
      });
      window.close(); // Закрываем popup
    });
  });
});
