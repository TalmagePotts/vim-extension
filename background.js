chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.action) return;
  
  switch (message.action) {
    case 'newTab':
      chrome.tabs.create({});
      break;
      
    case 'closeTab':
      if (sender.tab && sender.tab.id) {
        chrome.tabs.remove(sender.tab.id);
      }
      break;
      
    case 'duplicateTab':
      if (sender.tab && sender.tab.id) {
        chrome.tabs.duplicate(sender.tab.id);
      }
      break;
      
    case 'restoreTab':
      chrome.sessions.restore().catch(() => {
        // Handle case where no recent tabs to restore
        console.log('No recently closed tabs to restore');
      });
      break;
      
    case 'nextTab':
      chrome.tabs.query({currentWindow: true}, (tabs) => {
        const currentIndex = tabs.findIndex(tab => tab.id === sender.tab.id);
        const nextIndex = (currentIndex + 1) % tabs.length;
        chrome.tabs.update(tabs[nextIndex].id, {active: true});
      });
      break;
      
    case 'previousTab':
      chrome.tabs.query({currentWindow: true}, (tabs) => {
        const currentIndex = tabs.findIndex(tab => tab.id === sender.tab.id);
        const prevIndex = (currentIndex - 1 + tabs.length) % tabs.length;
        chrome.tabs.update(tabs[prevIndex].id, {active: true});
      });
      break;
      
    case 'firstTab':
      chrome.tabs.query({currentWindow: true}, (tabs) => {
        chrome.tabs.update(tabs[0].id, {active: true});
      });
      break;
      
    case 'lastTab':
      chrome.tabs.query({currentWindow: true}, (tabs) => {
        chrome.tabs.update(tabs[tabs.length - 1].id, {active: true});
      });
      break;
      
    case 'moveTabLeft':
      chrome.tabs.query({currentWindow: true}, (tabs) => {
        const currentIndex = tabs.findIndex(tab => tab.id === sender.tab.id);
        if (currentIndex > 0) {
          chrome.tabs.move(sender.tab.id, {index: currentIndex - 1});
        }
      });
      break;
      
    case 'moveTabRight':
      chrome.tabs.query({currentWindow: true}, (tabs) => {
        const currentIndex = tabs.findIndex(tab => tab.id === sender.tab.id);
        if (currentIndex < tabs.length - 1) {
          chrome.tabs.move(sender.tab.id, {index: currentIndex + 1});
        }
      });
      break;
      
    case 'pinTab':
      chrome.tabs.update(sender.tab.id, {pinned: true});
      break;
      
    case 'unpinTab':
      chrome.tabs.update(sender.tab.id, {pinned: false});
      break;
      
    case 'togglePinTab':
      chrome.tabs.update(sender.tab.id, {pinned: !sender.tab.pinned});
      break;
      
    case 'muteTab':
      chrome.tabs.update(sender.tab.id, {muted: true});
      break;
      
    case 'unmuteTab':
      chrome.tabs.update(sender.tab.id, {muted: false});
      break;
      
    case 'toggleMuteTab':
      chrome.tabs.update(sender.tab.id, {muted: !sender.tab.mutedInfo.muted});
      break;
      
    case 'visitPreviousTab':
      // Visit previously active tab
      chrome.storage.local.get(['previousTabId'], (result) => {
        if (result.previousTabId) {
          chrome.tabs.update(result.previousTabId, {active: true});
        }
      });
      break;
      
    case 'openUrlInNewTab':
      chrome.tabs.create({url: message.url});
      break;
      
    case 'openUrlInNewWindow':
      chrome.windows.create({url: message.url});
      break;
      
    case 'openUrlInIncognito':
      chrome.windows.create({url: message.url, incognito: true});
      break;
      
    case 'zoomIn':
      chrome.tabs.getZoom(sender.tab.id, (zoomFactor) => {
        chrome.tabs.setZoom(sender.tab.id, zoomFactor + 0.1);
      });
      break;
      
    case 'zoomOut':
      chrome.tabs.getZoom(sender.tab.id, (zoomFactor) => {
        chrome.tabs.setZoom(sender.tab.id, Math.max(0.1, zoomFactor - 0.1));
      });
      break;
      
    case 'zoomReset':
      chrome.tabs.setZoom(sender.tab.id, 1.0);
      break;
      
    case 'openOmnibar':
      createOmnibar(message.type, sender.tab.id);
      break;
      
    case 'closeOmnibar':
      closeOmnibar();
      break;
      
    case 'searchTabs':
      searchTabs(sender.tab.id);
      break;
      
    case 'openHelp':
      chrome.tabs.create({url: chrome.runtime.getURL('help.html')});
      break;
      
    case 'closeOthersInWindow':
      chrome.tabs.query({currentWindow: true}, (tabs) => {
        const tabsToClose = tabs.filter(tab => tab.id !== sender.tab.id);
        chrome.tabs.remove(tabsToClose.map(tab => tab.id));
      });
      break;
      
    case 'closeTabsToRight':
      chrome.tabs.query({currentWindow: true}, (tabs) => {
        const currentIndex = tabs.findIndex(tab => tab.id === sender.tab.id);
        const tabsToClose = tabs.slice(currentIndex + 1);
        chrome.tabs.remove(tabsToClose.map(tab => tab.id));
      });
      break;
      
    case 'closeTabsToLeft':
      chrome.tabs.query({currentWindow: true}, (tabs) => {
        const currentIndex = tabs.findIndex(tab => tab.id === sender.tab.id);
        const tabsToClose = tabs.slice(0, currentIndex);
        chrome.tabs.remove(tabsToClose.map(tab => tab.id));
      });
      break;
      
    case 'moveTabToNewWindow':
      chrome.windows.create({tabId: sender.tab.id});
      break;
  }
});

// Track previous tab for ^ command
let previousTabId = null;

chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.storage.local.get(['currentTabId'], (result) => {
    if (result.currentTabId && result.currentTabId !== activeInfo.tabId) {
      previousTabId = result.currentTabId;
      chrome.storage.local.set({previousTabId: previousTabId});
    }
    chrome.storage.local.set({currentTabId: activeInfo.tabId});
  });
});

// Omnibar functionality
let omnibarTabId = null;

function createOmnibar(type, tabId) {
  omnibarTabId = tabId;
  
  // Inject omnibar into the current tab
  chrome.scripting.executeScript({
    target: {tabId: tabId},
    func: injectOmnibar,
    args: [type]
  });
}

function closeOmnibar() {
  if (omnibarTabId) {
    chrome.scripting.executeScript({
      target: {tabId: omnibarTabId},
      func: removeOmnibar
    });
    omnibarTabId = null;
  }
}

function injectOmnibar(type) {
  // Remove existing omnibar
  const existing = document.getElementById('vimium-omnibar');
  if (existing) existing.remove();
  
  // Create omnibar
  const omnibar = document.createElement('div');
  omnibar.id = 'vimium-omnibar';
  omnibar.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 600px;
    max-width: 90vw;
    background: #1a1a1a;
    border: 2px solid #ff9632;
    border-radius: 8px;
    z-index: 10000;
    font-family: monospace;
    box-shadow: 0 4px 20px rgba(0,0,0,0.5);
  `;
  
  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = getPlaceholder(type);
  input.style.cssText = `
    width: 100%;
    padding: 15px;
    background: transparent;
    border: none;
    color: #fff;
    font-size: 16px;
    outline: none;
  `;
  
  const results = document.createElement('div');
  results.id = 'vimium-omnibar-results';
  results.style.cssText = `
    max-height: 300px;
    overflow-y: auto;
    border-top: 1px solid #333;
  `;
  
  omnibar.appendChild(input);
  omnibar.appendChild(results);
  document.body.appendChild(omnibar);
  
  input.focus();
  
  // Handle input events
  input.addEventListener('input', (e) => {
    performOmnibarSearch(e.target.value, type, results);
  });
  
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      removeOmnibar();
    } else if (e.key === 'Enter') {
      const selected = results.querySelector('.selected');
      if (selected) {
        activateOmnibarResult(selected, type);
      } else if (input.value) {
        // Open as URL
        if (type.includes('newTab')) {
          chrome.runtime.sendMessage({action: 'openUrlInNewTab', url: input.value});
        } else {
          window.location.href = input.value;
        }
      }
      removeOmnibar();
    }
  });
  
  function getPlaceholder(type) {
    switch (type) {
      case 'bookmarks':
      case 'bookmarksNewTab':
        return 'Search bookmarks...';
      case 'history':
      case 'historyNewTab':
        return 'Search history...';
      case 'tabs':
        return 'Search tabs...';
      default:
        return 'Open URL or search...';
    }
  }
}

function removeOmnibar() {
  const omnibar = document.getElementById('vimium-omnibar');
  if (omnibar) omnibar.remove();
}

function performOmnibarSearch(query, type, resultsContainer) {
  if (!query) {
    resultsContainer.innerHTML = '';
    return;
  }
  
  // This would need to be implemented with proper Chrome API calls
  // For now, showing placeholder functionality
  resultsContainer.innerHTML = `
    <div style="padding: 10px; color: #ccc;">
      Searching for "${query}" in ${type}...
    </div>
  `;
}

function activateOmnibarResult(element, type) {
  const url = element.dataset.url;
  if (url) {
    if (type.includes('newTab')) {
      chrome.runtime.sendMessage({action: 'openUrlInNewTab', url: url});
    } else {
      window.location.href = url;
    }
  }
}

function searchTabs(currentTabId) {
  chrome.tabs.query({}, (tabs) => {
    // Inject tab search interface
    chrome.scripting.executeScript({
      target: {tabId: currentTabId},
      func: injectTabSearch,
      args: [tabs.filter(tab => tab.id !== currentTabId)]
    });
  });
}

function injectTabSearch(tabs) {
  injectOmnibar('tabs');
  
  const results = document.getElementById('vimium-omnibar-results');
  
  tabs.forEach((tab, index) => {
    const item = document.createElement('div');
    item.style.cssText = `
      padding: 10px 15px;
      border-bottom: 1px solid #333;
      cursor: pointer;
      color: #fff;
    `;
    item.innerHTML = `
      <div style="font-weight: bold;">${tab.title}</div>
      <div style="font-size: 12px; color: #999;">${tab.url}</div>
    `;
    item.dataset.tabId = tab.id;
    
    item.addEventListener('click', () => {
      chrome.runtime.sendMessage({action: 'switchToTab', tabId: tab.id});
      removeOmnibar();
    });
    
    results.appendChild(item);
  });
}

// Handle tab switching
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'switchToTab') {
    chrome.tabs.update(message.tabId, {active: true});
  }
});

// Extension startup
chrome.runtime.onStartup.addListener(() => {
  console.log('Vim Navigation Extension started');
});

chrome.runtime.onInstalled.addListener(() => {
  console.log('Vim Navigation Extension installed');
});