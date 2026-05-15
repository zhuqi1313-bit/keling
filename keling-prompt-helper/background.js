// background.js — 点击图标打开侧边栏 + 中转注入消息

chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ tabId: tab.id });
});

// 中转：侧边栏 → content script（解决侧边栏无法直接发消息的问题）
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'relayToContent') {
    const { tabId, payload } = msg;
    chrome.tabs.sendMessage(tabId, payload, (res) => {
      if (chrome.runtime.lastError) {
        // content script 未注入，尝试先注入再发送
        chrome.scripting.executeScript({
          target: { tabId },
          files: ['content.js']
        }).then(() => {
          setTimeout(() => {
            chrome.tabs.sendMessage(tabId, payload, (res2) => {
              sendResponse(res2 || { success: false });
            });
          }, 300);
        }).catch(() => sendResponse({ success: false }));
        return;
      }
      sendResponse(res || { success: false });
    });
    return true;
  }
});
