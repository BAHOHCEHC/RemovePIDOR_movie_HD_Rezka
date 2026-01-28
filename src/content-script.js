// Загружаем фильтры и запускаем скрипт 
chrome.storage.sync.get(["filterCountries"], (data) => {
  if (window.location.hostname.includes("rezka")) { // Проверяем, содержит ли URL "rezka"
    const keywords = data.filterCountries || [];
    if (keywords.length > 0) {
      initRemoving(keywords);
    }
  }

  if (window.location.hostname === "www.evernote.com" && window.location.pathname.startsWith("/client/web")) {
    removeReactModalPortal();
  }
});

// Единый слушатель сообщений
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.action) return;
  
  if (window.location.hostname.includes("rezka")) {
    switch (message.action) {
      case "reloadPage":
        location.reload(); // Перезагружаем текущую страницу
        break;
      case "applyFilters":
        chrome.storage.sync.get(["filterCountries"], (data) => {
          const keywords = data.filterCountries || [];
          if (keywords.length > 0) {
            initRemoving(keywords);
          }
        });
        break;
    }
  }
});

// Проверяет, содержит ли элемент текст с ключевыми словами
function containsKeyword(element, keywords) {
  if (!element || !Array.isArray(keywords) || keywords.length === 0) return false;
  
  try {
    const textContent = element.textContent || "";
    if (!textContent.trim()) return false;
    
    const lowerCaseText = textContent.toLowerCase();
    return keywords.some((keyword) => {
      if (!keyword || typeof keyword !== 'string') return false;
      return lowerCaseText.includes(keyword.toLowerCase());
    });
  } catch (error) {
    console.warn("Ошибка при проверке ключевых слов:", error);
    return false;
  }
}

// Основная функция для поиска и удаления
function findParentWithMostFirstLevelChildren() {
  const body = document.body;
  if (!body) return null;
  
  let maxParent = null;
  let maxChildrenCount = 0;

  function isIgnoredElement(element) {
    if (!element || !element.tagName) return true;
    
    const tagName = element.tagName.toLowerCase();
    return (
      tagName === "footer" ||
      tagName === "script" ||
      tagName === "header" ||
      tagName === "style" ||
      tagName === "meta" ||
      tagName === "link" ||
      (tagName === "div" && element.children.length === 0)
    );
  }

  function countValidChildren(element) {
    if (!element || !element.children) return 0;
    
    return Array.from(element.children).filter(
      (child) => child && child.tagName && child.tagName.toLowerCase() === "div" && !isIgnoredElement(child)
    ).length;
  }

  function traverse(node, depth = 0) {
    // Ограничиваем глубину поиска для производительности
    if (depth > 8 || !node || isIgnoredElement(node)) return;

    try {
      const childrenCount = countValidChildren(node);

      if (childrenCount > maxChildrenCount) {
        maxChildrenCount = childrenCount;
        maxParent = node;
      }

      // Ограничиваем количество обрабатываемых дочерних элементов
      const children = Array.from(node.children).slice(0, 20);
      children.forEach((child) => {
        if (child && child.parentNode === node) {
          traverse(child, depth + 1);
        }
      });
    } catch (error) {
      console.warn("Ошибка при обходе DOM:", error);
    }
  }

  traverse(body);

  return maxParent;
}

function removeBlocksWithKeywords(parent, keywords) {
  if (!parent || !parent.children || !Array.isArray(keywords) || keywords.length === 0) return;

  // Создаем копию массива, чтобы избежать проблем при удалении элементов
  const children = Array.from(parent.children);
  
  children.forEach((child) => {
    // Проверяем, что элемент все еще существует в DOM и является дочерним
    if (child && child.parentNode === parent && document.contains(child)) {
      try {
        if (containsKeyword(child, keywords)) {
          child.remove();
        } else {
          // Рекурсивно обрабатываем дочерние элементы только если они существуют
          if (child.children && child.children.length > 0) {
            removeBlocksWithKeywords(child, keywords);
          }
        }
      } catch (error) {
        console.warn("Ошибка при обработке элемента:", error);
      }
    }
  });
}

function initRemoving(keywords) {
  const blockWithMostChildren = findParentWithMostFirstLevelChildren();

  if (blockWithMostChildren) {
    console.log("Блок с наибольшим количеством children найден:", blockWithMostChildren);
    removeBlocksWithKeywords(blockWithMostChildren, keywords);
  } else {
    console.log("Подходящий блок не найден.");
  }
}

// Удаляет div.ReactModalPortal каждые 5 секунд и выключает слушатель после нахождения
function removeReactModalPortal() {
  let attempts = 0;
  const maxAttempts = 12; // Максимум 1 минута (12 * 5 секунд)
  
  const interval = setInterval(() => {
    attempts++;
    const modalPortal = document.querySelector('div.ReactModalPortal');
    if (modalPortal) {
      console.log("Удаляем div.ReactModalPortal");
      try {
        modalPortal.remove();
      } catch (error) {
        console.warn("Ошибка при удалении ReactModalPortal:", error);
      }
      clearInterval(interval); // Выключаем таймер
    } else if (attempts >= maxAttempts) {
      console.log("ReactModalPortal не найден после", maxAttempts, "попыток, останавливаем поиск");
      clearInterval(interval); // Выключаем таймер по таймауту
    }
  }, 5000); // Интервал 5 секунд
}



// // Функция для замены текста в элементах
// function replaceWordInText(node, targetWord, replacementWord) {
//   if (node.nodeType === Node.TEXT_NODE) {
//     const regex = new RegExp(targetWord, "gi"); // Регулярное выражение для поиска слова (регистронезависимо)
//     node.textContent = node.textContent.replace(regex, replacementWord);
//   }
// }

// // Основная функция для обхода DOM
// function replaceWordInPage(targetWord, replacementWord) {
//   const elements = document.body.getElementsByTagName("*"); // Получаем все элементы на странице

//   Array.from(elements).forEach((element) => {
//     const tagName = element.tagName.toLowerCase();

//     // Пропускаем <script> и пустые элементы
//     if (tagName === "script") {
//       return;
//     }

//     // Рекурсивно заменяем текст в текущем элементе и его дочерних
//     Array.from(element.childNodes).forEach((childNode) =>
//       replaceWordInText(childNode, targetWord, replacementWord)
//     );
//   });
// }

// // Заменяем слово "РОССИЯ" на "ПИДОРАШКА"
// replaceWordInPage("РОССИЯ", "ПИДОРАШКА");
// replaceWordInPage("РОССИи", "ПИДОРАШКИ");
