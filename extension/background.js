// background.js - Background script for the Chrome Extension

chrome.runtime.onInstalled.addListener(() => {
  // Configure the extension to open the Side Panel when the toolbar icon is clicked
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error("Error setting side panel behavior:", error));

  // Automatically inject content.js into all currently open tabs
  chrome.tabs.query({ url: ["http://*/*", "https://*/*"] }, (tabs) => {
    if (chrome.runtime.lastError || !tabs) return;
    
    tabs.forEach(tab => {
      // Skip system pages
      if (!tab.id || !tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("edge://") || tab.url.startsWith("about:")) {
        return;
      }
      
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"]
      }, () => {
        // Inspect lastError to prevent service worker warnings/crashes
        const err = chrome.runtime.lastError;
      });
    });
  });
});

// Trigger side panel setPanelBehavior on startup to be completely reliable
chrome.runtime.onStartup.addListener(() => {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error("Error setting side panel behavior:", error));
});
