(function() {
  'use strict';

  // Inject CSS styles
  const css = `
    #vimium-omnibar {
      position: fixed !important;
      top: 50% !important;
      left: 50% !important;
      transform: translate(-50%, -50%) !important;
      width: 600px !important;
      max-width: 90vw !important;
      background: #1a1a1a !important;
      border: 2px solid #ff9632 !important;
      border-radius: 8px !important;
      z-index: 10000 !important;
      font-family: monospace !important;
      box-shadow: 0 4px 20px rgba(0,0,0,0.5) !important;
    }
    #vimium-omnibar input {
      width: 100% !important;
      padding: 15px !important;
      background: transparent !important;
      border: none !important;
      color: #fff !important;
      font-size: 16px !important;
      outline: none !important;
      box-sizing: border-box !important;
    }
    .vimium-find-highlight {
      background-color: #ffff00 !important;
      color: #000 !important;
      padding: 1px 2px !important;
      border-radius: 2px !important;
    }
    .vimium-find-highlight.current {
      background-color: #ff9632 !important;
    }
    .vimium-link-hint {
      position: fixed !important;
      background: #ff9632 !important;
      color: #000 !important;
      font-family: monospace !important;
      font-size: 12px !important;
      font-weight: bold !important;
      padding: 2px 4px !important;
      border-radius: 2px !important;
      z-index: 10000 !important;
      pointer-events: none !important;
      line-height: 1 !important;
      text-shadow: none !important;
      box-shadow: 0 1px 3px rgba(0,0,0,0.3) !important;
    }
    #vimium-find-dialog {
      position: fixed !important;
      bottom: 20px !important;
      left: 20px !important;
      background: #1a1a1a !important;
      color: #fff !important;
      padding: 10px !important;
      border-radius: 4px !important;
      font-family: monospace !important;
      font-size: 14px !important;
      z-index: 10000 !important;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3) !important;
      border: 1px solid #333 !important;
    }
    #vimium-message {
      position: fixed !important;
      top: 20px !important;
      right: 20px !important;
      background: #1a1a1a !important;
      color: #fff !important;
      padding: 10px 15px !important;
      border-radius: 4px !important;
      font-family: monospace !important;
      font-size: 14px !important;
      z-index: 10000 !important;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3) !important;
      border: 1px solid #333 !important;
    }
    .cursor { animation: blink 1s infinite; }
    @keyframes blink { 0%, 50% { opacity: 1; } 51%, 100% { opacity: 0; } }
  `;
  
  // Wait for document to be ready before injecting styles
  function injectStyles() {
    const style = document.createElement('style');
    style.textContent = css;
    const target = document.head || document.documentElement;
    if (target) {
      target.appendChild(style);
    } else {
      // Retry if document isn't ready
      setTimeout(injectStyles, 50);
    }
  }
  
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectStyles);
  } else {
    injectStyles();
  }

  let isEnabled = true;
  let mode = 'normal'; // normal, insert, visual, find
  let keySequence = '';
  let count = '';
  let findMode = false;
  let findQuery = '';
  let findIndex = 0;
  let findMatches = [];
  let linkHintsMode = false;
  let linkHints = [];
  let visualMode = false;
  let visualStart = null;
  let marks = {};
  let omnibarActive = false;
  let elementNavigationMode = false;
  let currentElementIndex = 0;
  let navigableElements = [];

  const keyMappings = {
    // Navigation
    'j': () => scrollBy(0, 60),
    'k': () => scrollBy(0, -60),
    'h': () => scrollBy(-60, 0),
    'l': () => scrollBy(60, 0),
    'gg': () => scrollToTop(),
    'G': () => scrollToBottom(),
    'd': () => scrollBy(0, window.innerHeight / 2),
    'u': () => scrollBy(0, -window.innerHeight / 2),
    'J': () => chrome.runtime.sendMessage({action: 'previousTab'}),
    'K': () => chrome.runtime.sendMessage({action: 'nextTab'}),
    'H': () => window.history.back(),
    'L': () => window.history.forward(),
    
    // Link hints
    'f': () => activateLinkHints('current', false), // Basic detection
    'F': () => activateLinkHints('current', true),  // Enhanced detection
    
    // Page actions
    'r': () => location.reload(),
    'yy': () => copyCurrentUrl(),
    'gu': () => goUp(),
    'gU': () => goToRoot(),
    
    // Tab management
    't': () => chrome.runtime.sendMessage({action: 'newTab'}),
    'x': () => chrome.runtime.sendMessage({action: 'closeTab'}),
    'X': () => chrome.runtime.sendMessage({action: 'restoreTab'}),
    'T': () => chrome.runtime.sendMessage({action: 'searchTabs'}),
    
    // Find
    '/': () => enterFindMode(),
    'n': () => findNext(),
    'N': () => findPrevious(),
    
    // Modes
    'i': () => enterInsertMode(),
    'v': () => enterVisualMode(),
    'V': () => enterVisualLineMode(),
    'Escape': () => exitToNormalMode(),
    
    // Omnibar
    'o': () => openOmnibar('current'),
    'O': () => openOmnibar('newTab'),
    'b': () => openOmnibar('bookmarks'),
    'B': () => openOmnibar('bookmarksNewTab'),
    
    // Focus
    'gi': () => focusInput(),
    'gf': () => focusFrame(),
    
    // Link hints for new tab
    'sf': () => activateLinkHints('newTab', false), // Basic detection, new tab
    'sF': () => activateLinkHints('newTab', true),  // Enhanced detection, new tab
    
    // Marks
    'm': (key) => setMark(key),
    "'": (key) => jumpToMark(key),
    
    // Advanced
    '?': () => showHelp(),
    'c': () => enterElementNavigationMode(),
    '^': () => chrome.runtime.sendMessage({action: 'visitPreviousTab'}),
    'g0': () => chrome.runtime.sendMessage({action: 'firstTab'}),
    'g$': () => chrome.runtime.sendMessage({action: 'lastTab'}),
    '<<': () => chrome.runtime.sendMessage({action: 'moveTabLeft'}),
    '>>': () => chrome.runtime.sendMessage({action: 'moveTabRight'}),
    'yt': () => chrome.runtime.sendMessage({action: 'duplicateTab'}),
    'yf': () => activateLinkHints('copy', false), // Copy link (basic detection)
    'yF': () => activateLinkHints('copy', true),  // Copy link (enhanced detection)
    'p': () => openClipboard('current'),
    'P': () => openClipboard('newTab'),
    'gE': () => editUrl(),
    'gf': () => nextFrame(),
    'gF': () => mainFrame(),
    '+': () => chrome.runtime.sendMessage({action: 'zoomIn'}),
    '-': () => chrome.runtime.sendMessage({action: 'zoomOut'}),
    'z0': () => chrome.runtime.sendMessage({action: 'zoomReset'}),
    'gs': () => viewSource(),
    ']]': () => followNextLink(),
    '[[': () => followPreviousLink()
  };

  // Ctrl+key mappings that work even in text inputs
  const ctrlKeyMappings = {
    // Navigation (Ctrl+vim keys)
    'j': () => scrollBy(0, 60),
    'k': () => scrollBy(0, -60),
    'h': () => scrollBy(-60, 0),
    'l': () => scrollBy(60, 0),
    'd': () => scrollBy(0, window.innerHeight / 2),
    'u': () => scrollBy(0, -window.innerHeight / 2),
    
    // Find (using ; instead of / to avoid conflicts)
    ';': () => enterFindMode(),
    'n': () => findNext(),
    'm': () => findPrevious(), // Ctrl+M for previous (instead of N)
    
    // Quick access
    '?': () => showHelp(),
    'Escape': () => resetState(),
    
    // History (using safe keys)
    '[': () => window.history.back(),
    ']': () => window.history.forward()
  };


  function isInputElement(element) {
    if (!element) return false;
    
    const tagName = element.tagName.toLowerCase();
    const inputTypes = ['input', 'textarea', 'select'];
    
    // Check for explicit input elements
    if (inputTypes.includes(tagName)) {
      // For input elements, check if they're actually text inputs
      if (tagName === 'input') {
        const type = element.type.toLowerCase();
        const textInputTypes = ['text', 'email', 'password', 'search', 'url', 'tel'];
        return textInputTypes.includes(type);
      }
      return true;
    }
    
    // Check for contentEditable
    if (element.contentEditable === 'true') return true;
    
    // Check for role-based inputs
    const role = element.getAttribute('role');
    if (role === 'textbox' || role === 'searchbox') return true;
    
    // Check for common SPA input patterns
    const classList = element.classList.toString().toLowerCase();
    if (classList.includes('input') || classList.includes('editor') || classList.includes('textbox')) {
      return true;
    }
    
    return false;
  }

  function shouldIgnoreKey(event) {
    if (!isEnabled) return true;
    if (mode === 'insert') return true;
    
    // Allow Ctrl+vim commands even in input fields
    if (event.ctrlKey && !event.altKey && !event.metaKey) {
      return false; // Don't ignore Ctrl+key combinations
    }
    
    
    if (isInputElement(event.target)) return true;
    if (event.altKey || event.metaKey) return true;
    return false;
  }

  function handleKeydown(event) {
    // Debug logging
    if (shouldIgnoreKey(event)) {
      console.log('Vim Navigation: Key ignored:', event.key, 'Target:', event.target.tagName, 'ContentEditable:', event.target.contentEditable, 'Mode:', mode);
      return;
    }
    
    console.log('Vim Navigation: Key pressed:', event.key, 'Mode:', mode, 'Enabled:', isEnabled);

    if (findMode) {
      handleFindMode(event);
      return;
    }

    if (linkHintsMode) {
      handleLinkHints(event);
      return;
    }

    if (elementNavigationMode) {
      handleElementNavigation(event);
      return;
    }

    if (omnibarActive) {
      handleOmnibar(event);
      return;
    }

    const key = event.key;
    
    // Handle Ctrl+key combinations (work even in text inputs)
    if (event.ctrlKey && !event.altKey && !event.metaKey) {
      // Handle manual activation shortcut
      if (event.shiftKey && key === 'V') {
        isEnabled = true;
        mode = 'normal';
        showMessage('Vim navigation force activated');
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      
      // Skip common browser shortcuts
      const browserShortcuts = ['a', 'c', 'v', 'x', 'z', 'y', 's', 'o', 'p', 'g', 'e', 'i', 'b'];
      if (browserShortcuts.includes(key.toLowerCase())) {
        return; // Let browser handle these
      }
      
      // Check if this is a Ctrl+vim command
      if (ctrlKeyMappings[key]) {
        const repeatCount = parseInt(count) || 1;
        for (let i = 0; i < repeatCount; i++) {
          ctrlKeyMappings[key]();
        }
        resetKeyState();
        event.preventDefault();
        event.stopPropagation();
        showMessage(`Ctrl+${key} executed`);
        return;
      }
    }

    
    if (key === 'Escape') {
      // If we're in a textbox, unfocus it first
      if (isInputElement(event.target)) {
        event.target.blur();
        showMessage('Unfocused input - Normal mode');
      } else {
        resetState();
      }
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    // Handle count digits (but not if we're building a command sequence)
    // Skip '0' as the first digit since it doesn't make sense as a count
    if (key >= '1' && key <= '9' && keySequence === '' && count === '') {
      count += key;
      showMessage(`Count: ${count}`);
      event.preventDefault();
      event.stopPropagation();
      return;
    } else if (key >= '0' && key <= '9' && keySequence === '' && count !== '') {
      // Allow subsequent digits including 0
      count += key;
      showMessage(`Count: ${count}`);
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    keySequence += key;
    
    if (executeCommand(keySequence)) {
      resetKeyState();
      event.preventDefault();
      event.stopPropagation();
    } else if (!hasPartialMatch(keySequence)) {
      resetKeyState();
    } else {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function executeCommand(sequence) {
    const repeatCount = parseInt(count) || 1;
    console.log('Vim Navigation: Executing command:', sequence, 'with count:', count, 'repeatCount:', repeatCount);
    
    if (keyMappings[sequence]) {
      // Special handling for scroll commands to make smooth scrolling work with counts
      if (['j', 'k', 'h', 'l', 'd', 'u'].includes(sequence)) {
        executeScrollCommand(sequence, repeatCount);
      } else {
        for (let i = 0; i < repeatCount; i++) {
          keyMappings[sequence]();
        }
      }
      return true;
    }
    
    if (sequence.startsWith('m') && sequence.length === 2) {
      setMark(sequence[1]);
      return true;
    }
    
    if (sequence.startsWith("'") && sequence.length === 2) {
      jumpToMark(sequence[1]);
      return true;
    }
    
    return false;
  }

  function hasPartialMatch(sequence) {
    return Object.keys(keyMappings).some(key => key.startsWith(sequence));
  }

  function resetKeyState() {
    keySequence = '';
    count = '';
  }

  function resetState() {
    resetKeyState();
    exitFindMode();
    exitLinkHints();
    exitElementNavigation();
    exitVisualMode();
    exitOmnibar();
    mode = 'normal';
    showMessage('Normal mode');
  }

  // Navigation functions
  function getOptimalScrollDistance() {
    // Get the computed line height of body or main content
    const body = document.body || document.documentElement;
    const computedStyle = window.getComputedStyle(body);
    const fontSize = parseFloat(computedStyle.fontSize) || 16;
    const lineHeight = computedStyle.lineHeight;
    
    let lineHeightPx;
    if (lineHeight === 'normal') {
      lineHeightPx = fontSize * 1.2; // Browser default
    } else if (lineHeight.endsWith('px')) {
      lineHeightPx = parseFloat(lineHeight);
    } else {
      lineHeightPx = fontSize * parseFloat(lineHeight);
    }
    
    // Return 1-2 lines worth of scrolling (closer to native macOS)
    return Math.max(20, Math.min(40, lineHeightPx * 1.5));
  }

  function scrollBy(x, y) {
    window.scrollBy({
      left: x,
      top: y,
      behavior: 'smooth'
    });
  }

  function executeScrollCommand(command, repeatCount) {
    const scrollDistance = getOptimalScrollDistance();
    let deltaX = 0, deltaY = 0;
    
    switch(command) {
      case 'j':
        deltaY = scrollDistance * repeatCount;
        break;
      case 'k':
        deltaY = -scrollDistance * repeatCount;
        break;
      case 'h':
        deltaX = -scrollDistance * repeatCount;
        break;
      case 'l':
        deltaX = scrollDistance * repeatCount;
        break;
      case 'd':
        deltaY = (window.innerHeight / 2) * repeatCount;
        break;
      case 'u':
        deltaY = -(window.innerHeight / 2) * repeatCount;
        break;
    }
    
    // Use accumulated scrolling for smooth animation
    window.scrollBy({
      left: deltaX,
      top: deltaY,
      behavior: 'smooth'
    });
  }

  function scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: 'instant'
    });
  }

  function scrollToBottom() {
    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: 'instant'
    });
  }


  function copyCurrentUrl() {
    navigator.clipboard.writeText(window.location.href).then(() => {
      showMessage('URL copied to clipboard');
    });
  }

  function goUp() {
    const url = new URL(window.location.href);
    const pathParts = url.pathname.split('/').filter(part => part);
    if (pathParts.length > 0) {
      pathParts.pop();
      url.pathname = '/' + pathParts.join('/');
      window.location.href = url.toString();
    }
  }

  function goToRoot() {
    const url = new URL(window.location.href);
    url.pathname = '/';
    url.search = '';
    url.hash = '';
    window.location.href = url.toString();
  }

  // Find mode functions
  function enterFindMode() {
    findMode = true;
    findQuery = '';
    createFindDialog();
  }

  function exitFindMode() {
    findMode = false;
    findQuery = '';
    findMatches = [];
    findIndex = 0;
    removeFindDialog();
    clearHighlights();
  }

  function createFindDialog() {
    if (!document.body) {
      setTimeout(createFindDialog, 100);
      return;
    }
    
    const dialog = document.createElement('div');
    dialog.id = 'vimium-find-dialog';
    dialog.style.cssText = `
      position: fixed;
      bottom: 20px;
      left: 20px;
      background: #1a1a1a;
      color: #fff;
      padding: 10px;
      border-radius: 4px;
      font-family: monospace;
      font-size: 14px;
      z-index: 10000;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3);
    `;
    dialog.innerHTML = `
      <div>Find: <span id="vimium-find-query"></span><span class="cursor">|</span></div>
      <div id="vimium-find-count" style="font-size: 12px; opacity: 0.7;"></div>
    `;
    document.body.appendChild(dialog);
  }

  function removeFindDialog() {
    const dialog = document.getElementById('vimium-find-dialog');
    if (dialog) dialog.remove();
  }

  function updateFindDialog() {
    const queryEl = document.getElementById('vimium-find-query');
    const countEl = document.getElementById('vimium-find-count');
    if (queryEl) queryEl.textContent = findQuery;
    if (countEl && findMatches.length > 0) {
      countEl.textContent = `${findIndex + 1} of ${findMatches.length}`;
    }
  }

  function handleFindMode(event) {
    // Prevent duplicate handling
    event.preventDefault();
    event.stopPropagation();
    
    if (event.key === 'Enter') {
      // Exit find input mode but keep search active for n/N navigation
      findMode = false;
      removeFindDialog();
      // Keep highlights and matches for n/N navigation
      return;
    }
    
    if (event.key === 'Escape') {
      exitFindMode();
      return;
    }
    
    if (event.key === 'Backspace') {
      findQuery = findQuery.slice(0, -1);
      performFind();
      return;
    }
    
    if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
      findQuery += event.key;
      performFind();
    }
  }

  function performFind() {
    clearHighlights();
    findMatches = [];
    findIndex = 0;
    
    if (!findQuery) {
      updateFindDialog();
      return;
    }
    
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );
    
    let node;
    while (node = walker.nextNode()) {
      const text = node.textContent;
      if (!text || text.length === 0) continue;
      
      const regex = new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      let match;
      
      while ((match = regex.exec(text)) !== null) {
        const start = match.index;
        const end = match.index + match[0].length;
        
        // Validate the match bounds
        if (start >= 0 && end <= text.length && start < end) {
          findMatches.push({
            node: node,
            start: start,
            end: end,
            text: match[0]
          });
        }
      }
    }
    
    highlightMatches();
    updateFindDialog();
    
    if (findMatches.length > 0) {
      scrollToMatch(0);
    }
  }

  function highlightMatches() {
    findMatches.forEach((match, index) => {
      try {
        // Validate that the node still exists and has the expected text
        if (!match.node || !match.node.parentNode || match.node.nodeType !== Node.TEXT_NODE) {
          return;
        }
        
        const nodeLength = match.node.textContent.length;
        const start = Math.min(match.start, nodeLength);
        const end = Math.min(match.end, nodeLength);
        
        // Skip if the range is invalid
        if (start >= end || start >= nodeLength) {
          return;
        }
        
        const span = document.createElement('span');
        span.className = `vimium-find-highlight ${index === findIndex ? 'current' : ''}`;
        span.style.cssText = `
          background-color: ${index === findIndex ? '#ff9632' : '#ffff00'};
          color: #000;
          padding: 1px 2px;
          border-radius: 2px;
        `;
        
        const range = document.createRange();
        range.setStart(match.node, start);
        range.setEnd(match.node, end);
        range.surroundContents(span);
      } catch (error) {
        console.log('Vim Navigation: Error highlighting match:', error);
        // Skip this match if we can't highlight it
      }
    });
  }

  function clearHighlights() {
    document.querySelectorAll('.vimium-find-highlight').forEach(el => {
      try {
        const parent = el.parentNode;
        if (parent) {
          parent.replaceChild(document.createTextNode(el.textContent), el);
          parent.normalize();
        }
      } catch (error) {
        console.log('Vim Navigation: Error clearing highlight:', error);
        // Try to remove the element if we can't replace it
        try {
          el.remove();
        } catch (removeError) {
          // Ignore if we can't remove it either
        }
      }
    });
  }

  function findNext() {
    if (findMatches.length === 0) {
      showMessage('No search results');
      return;
    }
    clearHighlights();
    findIndex = (findIndex + 1) % findMatches.length;
    highlightMatches();
    scrollToMatch(findIndex);
    showMessage(`${findIndex + 1} of ${findMatches.length}`);
  }

  function findPrevious() {
    if (findMatches.length === 0) {
      showMessage('No search results');
      return;
    }
    clearHighlights();
    findIndex = (findIndex - 1 + findMatches.length) % findMatches.length;
    highlightMatches();
    scrollToMatch(findIndex);
    showMessage(`${findIndex + 1} of ${findMatches.length}`);
  }

  function scrollToMatch(index) {
    if (!findMatches[index]) return;
    const highlight = document.querySelectorAll('.vimium-find-highlight')[index];
    if (highlight) {
      highlight.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });
    }
  }

  // Link hints functions
  function activateLinkHints(action = 'current', useEnhancedDetection = false) {
    linkHintsMode = true;
    linkHints = [];
    
    const elements = getClickableElements(useEnhancedDetection);
    elements.forEach((el, index) => {
      const hint = createLinkHint(el, index, action);
      linkHints.push(hint);
    });
  }

  function getClickableElements(useEnhancedDetection = false) {
    const isCanvasSite = window.location.hostname.includes('instructure.com');
    
    const basicSelectors = [
      'a[href]',
      'button',
      'input[type="button"]',
      'input[type="submit"]',
      '[onclick]',
      '[role="button"]',
      '[tabindex]:not([tabindex="-1"])'
    ];
    
    const enhancedSelectors = [
      // Enhanced detection elements for any site when requested
      '[title]', // Elements with title attributes
      'svg[class*="check"]', // SVG elements with check in class name
      'svg[class*="button"]', // SVG elements with button in class name
      'div[class*="button"]', // Div elements with button in class name
      'div[title]', // Div elements with title attributes
      'span[title]', // Span elements with title attributes
      '[class*="clickable"]', // Elements with clickable in class name
      '[class*="interactive"]', // Elements with interactive in class name
      '[data-testid]', // Elements with test IDs (common in modern apps)
      '[aria-label]', // Elements with ARIA labels
      'li[role="menuitem"]', // Menu items
      'div[role="tab"]', // Tab elements
      '[role="checkbox"]', // Checkbox roles
      '[role="option"]' // Option roles
    ];
    
    // Use enhanced detection if explicitly requested OR if on Canvas site
    const useEnhanced = useEnhancedDetection || isCanvasSite;
    const selectors = useEnhanced ? [...basicSelectors, ...enhancedSelectors] : basicSelectors;
    
    return Array.from(document.querySelectorAll(selectors.join(', ')))
      .filter(el => {
        const rect = el.getBoundingClientRect();
        
        // Basic visibility check
        if (rect.width <= 0 || rect.height <= 0) return false;
        if (rect.top < -50 || rect.left < -50) return false;
        if (rect.bottom > window.innerHeight + 50 || rect.right > window.innerWidth + 50) return false;
        
        // Use enhanced filtering if enhanced detection is enabled
        if (useEnhanced) {
          const hasInteractiveClass = /click|button|interactive|task|check|select|toggle|menu|tab/i.test(el.className);
          const hasInteractiveAttribute = el.hasAttribute('title') || el.hasAttribute('aria-label') || el.hasAttribute('data-testid');
          const hasInteractiveParent = el.closest('[onclick], [role="button"], button, a[href]');
          const hasEventListeners = el.onclick || getComputedStyle(el).cursor === 'pointer';
          
          return hasInteractiveClass || hasInteractiveAttribute || hasInteractiveParent || hasEventListeners;
        } else {
          // Basic detection - trust the selectors
          return true;
        }
      });
  }

  function createLinkHint(element, index, action) {
    const hint = generateHintText(index);
    const rect = element.getBoundingClientRect();
    
    const hintEl = document.createElement('div');
    hintEl.className = 'vimium-link-hint';
    hintEl.textContent = hint;
    hintEl.style.cssText = `
      position: fixed;
      top: ${rect.top}px;
      left: ${rect.left}px;
      background: #ff9632;
      color: #000;
      font-family: monospace;
      font-size: 12px;
      font-weight: bold;
      padding: 2px 4px;
      border-radius: 2px;
      z-index: 10000;
      pointer-events: none;
      line-height: 1;
    `;
    
    if (document.body) {
      document.body.appendChild(hintEl);
    } else {
      document.documentElement.appendChild(hintEl);
    }
    
    return {
      element: element,
      hintElement: hintEl,
      hint: hint,
      action: action,
      matched: ''
    };
  }

  function generateHintText(index) {
    const chars = 'asdfghjkl';
    let result = '';
    let num = index;
    
    do {
      result = chars[num % chars.length] + result;
      num = Math.floor(num / chars.length);
    } while (num > 0);
    
    return result;
  }

  function handleLinkHints(event) {
    if (event.key === 'Escape') {
      exitLinkHints();
      event.preventDefault();
      return;
    }
    
    if (event.key === 'Enter') {
      // Enter to click the first visible hint
      const visibleHints = linkHints.filter(hint => hint.hintElement.style.display !== 'none');
      if (visibleHints.length > 0) {
        activateHint(visibleHints[0]);
        exitLinkHints();
      }
      event.preventDefault();
      return;
    }
    
    if (event.key.length === 1) {
      const key = event.key.toLowerCase();
      
      // Get the current sequence we're building
      const currentSequence = linkHints.find(hint => hint.matched.length > 0)?.matched || '';
      const newSequence = currentSequence + key;
      
      let exactMatches = [];
      let partialMatches = [];
      let hasAnyMatch = false;
      
      // First, check if the new sequence would match anything
      linkHints.forEach(hint => {
        if (hint.hint.startsWith(newSequence)) {
          hasAnyMatch = true;
          if (hint.hint === newSequence) {
            exactMatches.push(hint);
          } else {
            partialMatches.push(hint);
          }
        }
      });
      
      if (hasAnyMatch) {
        // Update the display only if we have matches
        linkHints.forEach(hint => {
          if (hint.hint.startsWith(newSequence)) {
            hint.matched = newSequence;
            hint.hintElement.style.display = 'block';
            
            if (hint.hint === newSequence) {
              hint.hintElement.style.backgroundColor = '#00ff00'; // Green for exact match
            } else {
              hint.hintElement.style.backgroundColor = '#ff9632'; // Orange for partial match
            }
          } else {
            hint.hintElement.style.display = 'none';
          }
        });
        
        // Auto-click logic: only if there's exactly one exact match and no partial matches
        if (exactMatches.length === 1 && partialMatches.length === 0) {
          setTimeout(() => {
            activateHint(exactMatches[0]);
            exitLinkHints();
          }, 100); // Small delay to show the green highlight
        } else {
          // Show status message for partial matches
          const totalVisible = partialMatches.length + exactMatches.length;
          showMessage(`Link hints: "${newSequence}" (${totalVisible} matches) - Continue typing or press Enter`);
        }
      } else {
        // No matches for the new sequence - keep the previous state
        showMessage(`No hints match "${newSequence}" - sequence remains "${currentSequence}"`);
      }
      
      event.preventDefault();
    }
  }

  function activateHint(hint) {
    const element = hint.element;
    const action = hint.action;
    
    // Check for javascript: URLs which are blocked by CSP
    if (element.href && element.href.startsWith('javascript:')) {
      showMessage('Skipped javascript: link (blocked by security policy)');
      return;
    }
    
    try {
      switch (action) {
        case 'current':
          element.click();
          break;
        case 'newTab':
          if (element.href && !element.href.startsWith('javascript:')) {
            chrome.runtime.sendMessage({
              action: 'openUrlInNewTab',
              url: element.href
            });
          } else {
            element.click();
          }
          break;
        case 'copy':
          if (element.href && !element.href.startsWith('javascript:')) {
            navigator.clipboard.writeText(element.href);
            showMessage('Link URL copied to clipboard');
          } else {
            showMessage('Cannot copy javascript: link');
          }
          break;
      }
    } catch (error) {
      console.log('Vim Navigation: Error activating hint:', error);
      showMessage('Error activating element (security restriction)');
    }
  }

  function exitLinkHints() {
    linkHintsMode = false;
    linkHints.forEach(hint => {
      hint.hintElement.remove();
    });
    linkHints = [];
  }

  // Element navigation mode functions
  function enterElementNavigationMode() {
    elementNavigationMode = true;
    currentElementIndex = 0;
    navigableElements = getNavigableElements();
    
    if (navigableElements.length === 0) {
      showMessage('No navigable elements found');
      elementNavigationMode = false;
      return;
    }
    
    highlightCurrentElement();
    showMessage(`Element navigation mode (${navigableElements.length} elements) - j/k to navigate, Enter to click, Esc to exit`);
  }

  function exitElementNavigation() {
    elementNavigationMode = false;
    removeElementHighlight();
    navigableElements = [];
    currentElementIndex = 0;
  }

  function getNavigableElements() {
    const isCanvasSite = window.location.hostname.includes('instructure.com');
    
    const basicSelectors = [
      'a[href]',
      'button',
      'input[type="button"]',
      'input[type="submit"]',
      'input[type="checkbox"]',
      'input[type="radio"]',
      'select',
      'textarea',
      'input[type="text"]',
      'input[type="email"]',
      'input[type="password"]',
      'input[type="search"]',
      '[onclick]',
      '[role="button"]',
      '[role="link"]',
      '[role="menuitem"]',
      '[tabindex]:not([tabindex="-1"])',
      '[contenteditable="true"]'
    ];
    
    const canvasSelectors = [
      // Canvas-specific and interactive elements (only on instructure.com)
      '[title]', // Elements with title attributes (like Canvas tasks)
      'svg[class*="check"]', // SVG elements with check in class name
      'svg[class*="button"]', // SVG elements with button in class name
      'div[class*="button"]', // Div elements with button in class name
      'div[title]', // Div elements with title attributes
      'span[title]', // Span elements with title attributes
      '[class*="clickable"]', // Elements with clickable in class name
      '[class*="interactive"]', // Elements with interactive in class name
      '[data-testid]', // Elements with test IDs (common in modern apps)
      '[aria-label]', // Elements with ARIA labels
      'li[role="menuitem"]', // Menu items
      'div[role="tab"]', // Tab elements
      '[role="checkbox"]', // Checkbox roles
      '[role="option"]' // Option roles
    ];
    
    const selectors = isCanvasSite ? [...basicSelectors, ...canvasSelectors] : basicSelectors;
    
    return Array.from(document.querySelectorAll(selectors.join(', ')))
      .filter(el => {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        
        // Basic visibility check
        if (rect.width <= 0 || rect.height <= 0) return false;
        if (style.visibility === 'hidden' || style.display === 'none') return false;
        if (rect.top < -50 || rect.left < -50) return false;
        if (rect.bottom > window.innerHeight + 50 || rect.right > window.innerWidth + 50) return false;
        
        // For Canvas sites, use enhanced detection
        if (isCanvasSite) {
          const hasInteractiveClass = /click|button|interactive|task|check|select|toggle|menu|tab/i.test(el.className);
          const hasInteractiveAttribute = el.hasAttribute('title') || el.hasAttribute('aria-label') || el.hasAttribute('data-testid');
          const hasInteractiveParent = el.closest('[onclick], [role="button"], button, a[href]');
          const hasEventListeners = el.onclick || getComputedStyle(el).cursor === 'pointer';
          
          return hasInteractiveClass || hasInteractiveAttribute || hasInteractiveParent || hasEventListeners;
        } else {
          // For non-Canvas sites, use basic detection only
          return true; // Basic selectors are already filtered by the selectors list
        }
      })
      .sort((a, b) => {
        const rectA = a.getBoundingClientRect();
        const rectB = b.getBoundingClientRect();
        
        // Sort by vertical position first, then horizontal
        if (Math.abs(rectA.top - rectB.top) > 10) {
          return rectA.top - rectB.top;
        }
        return rectA.left - rectB.left;
      });
  }

  function highlightCurrentElement() {
    removeElementHighlight();
    
    if (currentElementIndex >= 0 && currentElementIndex < navigableElements.length) {
      const element = navigableElements[currentElementIndex];
      const rect = element.getBoundingClientRect();
      
      // Create highlight overlay
      const highlight = document.createElement('div');
      highlight.id = 'vimium-element-highlight';
      highlight.style.cssText = `
        position: fixed;
        top: ${rect.top - 2}px;
        left: ${rect.left - 2}px;
        width: ${rect.width + 4}px;
        height: ${rect.height + 4}px;
        border: 3px solid #ff9632;
        background: rgba(255, 150, 50, 0.1);
        z-index: 10000;
        pointer-events: none;
        border-radius: 4px;
        box-shadow: 0 0 10px rgba(255, 150, 50, 0.5);
      `;
      
      document.body.appendChild(highlight);
      
      // Scroll element into view if needed
      element.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center',
        inline: 'center'
      });
    }
  }

  function removeElementHighlight() {
    const existing = document.getElementById('vimium-element-highlight');
    if (existing) existing.remove();
  }

  function handleElementNavigation(event) {
    event.preventDefault();
    event.stopPropagation();
    
    const key = event.key;
    
    if (key === 'Escape') {
      exitElementNavigation();
      return;
    }
    
    if (key === 'Enter' || key === ' ') {
      if (currentElementIndex >= 0 && currentElementIndex < navigableElements.length) {
        const element = navigableElements[currentElementIndex];
        activateElement(element);
        exitElementNavigation();
      }
      return;
    }
    
    const oldIndex = currentElementIndex;
    
    switch (key) {
      case 'j':
      case 'ArrowDown':
        currentElementIndex = Math.min(currentElementIndex + 1, navigableElements.length - 1);
        break;
      case 'k':
      case 'ArrowUp':
        currentElementIndex = Math.max(currentElementIndex - 1, 0);
        break;
      case 'h':
      case 'ArrowLeft':
        // Find previous element in same row
        currentElementIndex = findElementInDirection('left');
        break;
      case 'l':
      case 'ArrowRight':
        // Find next element in same row
        currentElementIndex = findElementInDirection('right');
        break;
      case 'g':
        currentElementIndex = 0;
        break;
      case 'G':
        currentElementIndex = navigableElements.length - 1;
        break;
    }
    
    if (currentElementIndex !== oldIndex) {
      highlightCurrentElement();
      const element = navigableElements[currentElementIndex];
      const elementInfo = getElementInfo(element);
      showMessage(`${currentElementIndex + 1}/${navigableElements.length}: ${elementInfo}`);
    }
  }

  function findElementInDirection(direction) {
    if (navigableElements.length === 0) return currentElementIndex;
    
    const currentElement = navigableElements[currentElementIndex];
    const currentRect = currentElement.getBoundingClientRect();
    const currentY = currentRect.top + currentRect.height / 2;
    
    let bestIndex = currentElementIndex;
    let bestDistance = Infinity;
    
    navigableElements.forEach((element, index) => {
      if (index === currentElementIndex) return;
      
      const rect = element.getBoundingClientRect();
      const elementY = rect.top + rect.height / 2;
      
      // Check if element is roughly in the same row (within 30px vertically)
      if (Math.abs(elementY - currentY) > 30) return;
      
      const isInCorrectDirection = direction === 'right' 
        ? rect.left > currentRect.right 
        : rect.right < currentRect.left;
      
      if (isInCorrectDirection) {
        const distance = direction === 'right' 
          ? rect.left - currentRect.right 
          : currentRect.left - rect.right;
        
        if (distance < bestDistance) {
          bestDistance = distance;
          bestIndex = index;
        }
      }
    });
    
    return bestIndex;
  }

  function activateElement(element) {
    const tagName = element.tagName.toLowerCase();
    
    if (tagName === 'input' || tagName === 'textarea' || element.contentEditable === 'true') {
      // Focus input elements
      element.focus();
      if (element.select) element.select();
      showMessage('Focused input element');
    } else {
      // Check for javascript: URLs which are blocked by CSP
      if (element.href && element.href.startsWith('javascript:')) {
        showMessage('Skipped javascript: link (blocked by security policy)');
        return;
      }
      
      try {
        // Click other elements
        element.click();
        showMessage('Clicked element');
      } catch (error) {
        console.log('Vim Navigation: Error clicking element:', error);
        showMessage('Error clicking element (security restriction)');
      }
    }
  }

  function getElementInfo(element) {
    const tagName = element.tagName.toLowerCase();
    let info = tagName;
    
    if (element.textContent) {
      const text = element.textContent.trim().substring(0, 30);
      if (text) info += `: "${text}"`;
    }
    
    if (element.href) {
      info += ` → ${element.href.substring(0, 40)}`;
    }
    
    if (element.title) {
      info += ` (${element.title})`;
    }
    
    return info;
  }

  // Visual mode functions
  function enterVisualMode() {
    mode = 'visual';
    visualMode = true;
    
    try {
      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        visualStart = selection.getRangeAt(0).cloneRange();
      } else {
        // Create a new range at the current cursor position
        const range = document.createRange();
        range.setStart(document.body, 0);
        range.collapse(true);
        visualStart = range;
        selection.removeAllRanges();
        selection.addRange(range);
      }
    } catch (error) {
      console.log('Vim Navigation: Error entering visual mode:', error);
      // Fallback: create a simple range
      const range = document.createRange();
      range.setStart(document.body, 0);
      range.collapse(true);
      visualStart = range;
    }
    
    showMessage('Visual mode');
  }

  function enterVisualLineMode() {
    mode = 'visual';
    visualMode = true;
    showMessage('Visual line mode');
  }

  function exitVisualMode() {
    mode = 'normal';
    visualMode = false;
    visualStart = null;
  }

  // Insert mode functions
  function enterInsertMode() {
    mode = 'insert';
    showMessage('Insert mode');
  }

  function exitToNormalMode() {
    mode = 'normal';
    showMessage('Normal mode');
  }

  // Focus functions
  function focusInput() {
    const inputs = document.querySelectorAll('input[type="text"], input[type="email"], input[type="password"], input[type="search"], textarea');
    if (inputs.length > 0) {
      inputs[0].focus();
      enterInsertMode();
    }
  }

  function focusFrame() {
    // Focus next frame if available
    window.focus();
  }

  // Marks functions
  function setMark(key) {
    marks[key] = {
      scrollX: window.scrollX,
      scrollY: window.scrollY,
      url: window.location.href
    };
    showMessage(`Mark '${key}' set`);
  }

  function jumpToMark(key) {
    const mark = marks[key];
    if (mark) {
      if (mark.url === window.location.href) {
        window.scrollTo(mark.scrollX, mark.scrollY);
      } else {
        window.location.href = mark.url;
      }
      showMessage(`Jumped to mark '${key}'`);
    }
  }

  // Omnibar functions
  function openOmnibar(type) {
    omnibarActive = true;
    chrome.runtime.sendMessage({
      action: 'openOmnibar',
      type: type
    });
  }

  function handleOmnibar(event) {
    if (event.key === 'Escape') {
      exitOmnibar();
      event.preventDefault();
    }
  }

  function exitOmnibar() {
    omnibarActive = false;
    chrome.runtime.sendMessage({action: 'closeOmnibar'});
  }

  // Utility functions
  function showMessage(text) {
    // Wait for body to be available
    if (!document.body) {
      setTimeout(() => showMessage(text), 100);
      return;
    }
    
    const existing = document.getElementById('vimium-message');
    if (existing) existing.remove();
    
    const message = document.createElement('div');
    message.id = 'vimium-message';
    message.textContent = text;
    message.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #1a1a1a;
      color: #fff;
      padding: 10px 15px;
      border-radius: 4px;
      font-family: monospace;
      font-size: 14px;
      z-index: 10000;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3);
    `;
    
    document.body.appendChild(message);
    
    setTimeout(() => {
      if (message.parentNode) {
        message.remove();
      }
    }, 2000);
  }

  function showHelp() {
    chrome.runtime.sendMessage({action: 'openHelp'});
  }

  function viewSource() {
    window.location.href = 'view-source:' + window.location.href;
  }

  function editUrl() {
    const newUrl = prompt('Edit URL:', window.location.href);
    if (newUrl && newUrl !== window.location.href) {
      window.location.href = newUrl;
    }
  }

  function openClipboard(target) {
    navigator.clipboard.readText().then(text => {
      if (target === 'newTab') {
        chrome.runtime.sendMessage({
          action: 'openUrlInNewTab',
          url: text
        });
      } else {
        window.location.href = text;
      }
    });
  }

  function followNextLink() {
    const nextSelectors = [
      'a[rel="next"]',
      'a:contains("next")',
      'a:contains("Next")',
      'a:contains(">")',
      'a:contains("→")'
    ];
    
    for (const selector of nextSelectors) {
      const link = document.querySelector(selector);
      if (link) {
        link.click();
        return;
      }
    }
  }

  function followPreviousLink() {
    const prevSelectors = [
      'a[rel="prev"]',
      'a[rel="previous"]',
      'a:contains("previous")',
      'a:contains("Previous")',
      'a:contains("<")',
      'a:contains("←")'
    ];
    
    for (const selector of prevSelectors) {
      const link = document.querySelector(selector);
      if (link) {
        link.click();
        return;
      }
    }
  }

  function nextFrame() {
    const frames = Array.from(document.querySelectorAll('iframe'));
    // Implementation for frame navigation would go here
  }

  function mainFrame() {
    if (window.parent !== window) {
      window.parent.focus();
    }
  }

  // Initialize with single event listener (no duplicates)
  document.addEventListener('keydown', handleKeydown, true);
  
  // Capture keyup events
  document.addEventListener('keyup', (event) => {
    if (event.key === 'Escape') {
      resetState();
    }
  }, true);

  // Listen for messages from background script
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.action) {
      case 'toggleEnabled':
        isEnabled = !isEnabled;
        showMessage(isEnabled ? 'Vim navigation enabled' : 'Vim navigation disabled');
        break;
      case 'focusInput':
        focusInput();
        break;
      case 'forceActivate':
        // Force activate on problematic sites
        isEnabled = true;
        mode = 'normal';
        showMessage('Vim navigation force activated');
        break;
    }
  });
  
  // Manual activation for problematic sites is now handled in main handleKeydown function

  // Early exit for non-main frames and unwanted domains
  if (window !== window.top) {
    console.log('Vim Navigation: Skipping iframe/frame');
    return;
  }
  
  const hostname = window.location.hostname;
  
  // Skip common tracking/CDN domains
  const skipDomains = [
    'googleapis.com', 'googletagmanager.com', 'google-analytics.com',
    'doubleclick.net', 'googlesyndication.com', 'stripe.com', 'stripe.network',
    'merge.dev', 'amazon-adsystem.com', 'amazonaws.com', 'cloudfront.net',
    'jsdelivr.net', 'unpkg.com', 'cdnjs.cloudflare.com'
  ];
  
  if (skipDomains.some(domain => hostname.includes(domain))) {
    console.log('Vim Navigation: Skipping tracking/CDN domain:', hostname);
    return;
  }
  
  // Only run on actual websites with content
  if (!document.body && document.readyState === 'complete') {
    console.log('Vim Navigation: No body element, skipping');
    return;
  }
  
  console.log('Vim Navigation Extension: Content script loaded on:', hostname);
  console.log('Document ready state:', document.readyState);
  console.log('Extension enabled:', isEnabled);
  console.log('Current mode:', mode);
  
  // Site-specific fixes
  if (hostname.includes('perplexity.ai')) {
    console.log('Vim Navigation: Applying Perplexity.ai specific fixes');
    // Perplexity has aggressive keyboard handling, so we need to be more aggressive
    setTimeout(() => {
      // Override their keyboard handlers after page loads
      document.querySelectorAll('*').forEach(el => {
        if (el.onkeydown) {
          el.onkeydown = null;
        }
      });
    }, 2000);
  }
  
  if (hostname.includes('chatgpt.com') || hostname.includes('chat.openai.com')) {
    console.log('Vim Navigation: Applying ChatGPT specific fixes');
  }
  
  showMessage('Vim navigation loaded');
  
  // Debug: Log when keys are pressed (using the same handler, not duplicate)
  // Removed duplicate listener - debugging is now in handleKeydown function

})();