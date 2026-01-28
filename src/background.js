chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.action) {
    console.warn("Получено некорректное сообщение:", message);
    return;
  }

  if (message.action === "reloadPage") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (chrome.runtime.lastError) {
        console.error("Ошибка при запросе вкладок:", chrome.runtime.lastError);
        return;
      }
      
      if (tabs && tabs.length > 0) {
        chrome.tabs.reload(tabs[0].id, (result) => {
          if (chrome.runtime.lastError) {
            console.error("Ошибка при перезагрузке вкладки:", chrome.runtime.lastError);
          }
        });
      } else {
        console.warn("Активная вкладка не найдена");
      }
    });
  }
});
