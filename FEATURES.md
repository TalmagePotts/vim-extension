# Vim Navigation Extension - Detailed Features Documentation

## Overview

This Chrome extension provides a complete Vim-style keyboard navigation experience for web browsing, replicating all functionality from the popular Vimium extension while maintaining complete invisibility (no UI elements, popups, or icons).

## Core Architecture

### Content Script (`content.js`)
- Runs on every webpage
- Handles all keyboard input and command processing
- Manages modal states (normal, insert, visual, find modes)
- Implements link hints, find functionality, and page navigation
- Injects CSS for UI elements dynamically

### Background Service Worker (`background.js`)
- Handles browser-level actions (tab management, history, bookmarks)
- Manages inter-tab communication
- Provides omnibar functionality
- Tracks tab state for advanced navigation features

### Permission Model
- **Minimal permissions**: Only requests necessary browser APIs
- **Host permissions**: Required for content script injection on all sites
- **Tab access**: For tab management and switching
- **Storage**: For marks and settings persistence
- **History/Bookmarks**: For omnibar search functionality

## Detailed Feature Implementation

### 1. Navigation System

#### Scrolling Commands
- **`j/k`**: Vertical scrolling (60px increments)
- **`h/l`**: Horizontal scrolling (60px increments) 
- **`d/u`**: Half-page scrolling (responsive to viewport size)
- **`gg/G`**: Absolute positioning (top/bottom of page)

**Implementation Details:**
- Uses `window.scrollBy()` with smooth behavior
- Respects system reduced-motion preferences
- Handles edge cases (already at top/bottom)
- Count prefixes multiply scroll distance

#### Smart Count Handling
- **Count accumulation**: Multi-digit numbers supported (`25j` scrolls 25 times)
- **Command execution**: Count applies to most navigation commands
- **Reset logic**: Count clears after command execution or escape

### 2. Link Hints System

#### Activation Modes
- **`f`**: Open in current tab
- **`F`**: Open in new tab (background)
- **`yf`**: Copy link URL to clipboard

#### Hint Generation Algorithm
```javascript
// Uses optimized character set for fastest typing
const chars = 'asdfghjkl';
// Generates shortest unique hints for all visible links
```

#### Element Detection
- **Clickable elements**: Links, buttons, form controls, ARIA elements
- **Visibility filtering**: Only shows hints for visible elements
- **Viewport bounds**: Filters elements within current view
- **Dynamic positioning**: Hints positioned at element's visual location

#### Selection Process
- **Progressive filtering**: Hints disappear as you type
- **Exact matching**: Must type complete hint sequence
- **Case insensitive**: Accepts both upper and lowercase
- **Escape handling**: `Escape` key cancels hint mode

### 3. Find Mode Implementation

#### Search Functionality
- **Live search**: Results update as you type
- **Regex escaping**: Special characters handled safely
- **Case insensitive**: Flexible matching by default
- **Text node traversal**: Uses TreeWalker for efficient DOM searching

#### Visual Highlighting
- **Current match**: Orange highlighting (`#ff9632`)
- **Other matches**: Yellow highlighting (`#ffff00`)
- **DOM manipulation**: Creates `<span>` elements around matches
- **Cleanup**: Properly removes highlights and normalizes text nodes

#### Navigation Controls
- **`n/N`**: Forward/backward through matches
- **Circular navigation**: Wraps around at beginning/end
- **Auto-scroll**: Centers current match in viewport
- **Match counter**: Shows position (e.g., "3 of 15")

### 4. Modal System

#### Mode Management
- **Normal mode**: Default state, all vim commands active
- **Insert mode**: Vim commands disabled, normal typing in inputs
- **Visual mode**: Text selection mode (basic implementation)
- **Find mode**: Special input mode for search

#### Input Field Detection
```javascript
function isInputElement(element) {
  const inputTypes = ['input', 'textarea', 'select'];
  return inputTypes.includes(element.tagName.toLowerCase()) || 
         element.contentEditable === 'true';
}
```

#### Mode Transitions
- **Auto-detection**: Automatically enters insert mode in form fields
- **Manual control**: `i` enters insert mode, `Escape` returns to normal
- **Visual feedback**: Status messages show current mode

### 5. Tab Management System

#### Core Tab Operations
- **Creation**: `t` creates new tab, inherits current window
- **Closure**: `x` closes current tab, `X` restores last closed
- **Navigation**: `J/K` for sequential navigation, `g0/g$` for endpoints
- **Duplication**: `yt` duplicates current tab with identical state

#### Advanced Tab Features
- **Previous tab**: `^` switches to previously active tab
- **Tab search**: `T` opens searchable tab list
- **Tab moving**: `<<` and `>>` reorder tabs within window
- **Pin management**: Toggle pinned state
- **Mute control**: Audio control for tabs

#### State Tracking
```javascript
// Background script maintains tab history
let previousTabId = null;
chrome.tabs.onActivated.addListener((activeInfo) => {
  // Track previous tab for ^ command
});
```

### 6. Omnibar/Vomnibar System

#### Search Types
- **URL/General**: `o/O` - Open URLs or search
- **Bookmarks**: `b/B` - Search bookmarks specifically  
- **History**: Search browsing history
- **Tabs**: `T` - Search and switch between open tabs

#### Implementation Architecture
- **Injection-based**: Creates overlay on current page
- **Fuzzy matching**: Intelligent search ranking
- **Keyboard navigation**: Arrow keys, Enter, Escape
- **Multi-source**: Combines bookmarks, history, and suggestions

#### Search Algorithm
- **Real-time filtering**: Updates as you type
- **Relevance scoring**: Prioritizes exact matches, then partial
- **Frequency weighting**: More visited items rank higher
- **URL vs Title**: Searches both URL and page title

### 7. Marks System

#### Mark Types
- **Local marks**: `a-z` - Page-specific positions
- **Implementation**: Stores scroll position and URL
- **Persistence**: Session-based (cleared on navigation)

#### Operations
- **Setting marks**: `m{a-z}` stores current position
- **Jumping**: `'{a-z}` navigates to stored position
- **Cross-page**: Handles URL changes gracefully

#### Storage Format
```javascript
marks[key] = {
  scrollX: window.scrollX,
  scrollY: window.scrollY,
  url: window.location.href
};
```

### 8. Page Actions

#### URL Manipulation
- **Copy URL**: `yy` copies current page URL
- **Go up**: `gu` removes last path segment
- **Go to root**: `gU` navigates to domain root
- **Edit URL**: `gE` prompts for URL modification

#### Page Control
- **Reload**: `r` refreshes current page
- **View source**: `gs` opens view-source: URL
- **Clipboard**: `p/P` opens clipboard content in current/new tab

#### Link Following
- **Next/Previous**: `]]` and `[[` follow pagination links
- **Smart detection**: Searches for common pagination patterns
- **Fallback chains**: Multiple selectors for broad compatibility

### 9. History Navigation

#### Browser History
- **Back/Forward**: `H/L` navigate browser history
- **Integration**: Uses native browser history API
- **State preservation**: Maintains scroll position and form data

#### Smart Navigation
- **URL hierarchy**: `gu` removes path segments intelligently
- **Protocol preservation**: Maintains HTTPS when possible
- **Query parameter handling**: Strips search parameters appropriately

### 10. Visual and Insert Modes

#### Visual Mode
- **Text selection**: `v` starts character-wise selection
- **Line selection**: `V` starts line-wise selection
- **Range tracking**: Stores selection start point
- **Integration**: Works with browser's native selection API

#### Insert Mode
- **Auto-detection**: Automatically activates in form fields
- **Manual activation**: `i` or `gi` (focus first input)
- **Scope**: Disables all vim commands while active
- **Exit**: `Escape` or clicking outside inputs

### 11. Advanced Commands

#### Zoom Control
- **Zoom in**: `+` increases zoom level
- **Zoom out**: `-` decreases zoom level  
- **Reset zoom**: `z0` returns to 100%
- **API integration**: Uses Chrome's zoom API

#### Frame Navigation
- **Next frame**: `gf` cycles through iframes
- **Main frame**: `gF` returns to main document
- **Limitations**: Subject to same-origin policy

#### Window Management
- **New window**: Move tabs to new windows
- **Close operations**: Close tabs to left/right
- **Incognito**: Open links in private windows

## Security Model and Limitations

### Chrome Extension Security

#### Content Security Policy (CSP)
- **Inline execution**: Limited by page CSP policies
- **Script injection**: Uses proper Chrome extension APIs
- **Cross-origin**: Restricted by same-origin policy
- **Permissions**: Minimal required permissions model

#### Manifest V3 Compliance
- **Service workers**: Uses background service worker instead of pages
- **API restrictions**: Some legacy APIs unavailable
- **Enhanced security**: Stricter content script isolation

### Browser API Limitations

#### Cross-Domain Restrictions
1. **Frame access**: Cannot access cross-origin iframes
2. **Clipboard operations**: May require user permission
3. **File system**: No direct file system access
4. **External applications**: Cannot launch external programs

#### Storage Limitations
1. **Session storage**: Marks limited to current session
2. **Sync limitations**: No cross-device synchronization
3. **Quota limits**: Storage subject to browser quotas
4. **Privacy mode**: Reduced functionality in incognito

#### Network Restrictions
1. **HTTPS enforcement**: Cannot downgrade to HTTP
2. **Mixed content**: Restrictions on HTTP resources in HTTPS pages
3. **CORS policies**: Cannot bypass cross-origin restrictions
4. **Content blocking**: Ad blockers may interfere

### Privacy Considerations

#### Data Collection
- **No tracking**: Extension collects no user data
- **Local storage**: All data stored locally only
- **No telemetry**: No usage statistics transmitted
- **Minimal permissions**: Only requests necessary browser access

#### Sensitive Information
- **Password fields**: Respects input type security
- **Private browsing**: Limited functionality in incognito mode
- **SSL certificates**: Cannot access certificate information
- **Browser security**: Respects all browser security policies

### Performance Considerations

#### Memory Usage
- **Event listeners**: Efficient keyboard event handling
- **DOM modifications**: Minimal DOM manipulation
- **Cleanup**: Proper removal of temporary elements
- **Background script**: Lightweight service worker

#### CPU Impact
- **Debouncing**: Efficient input handling
- **Search optimization**: Fast text search algorithms
- **Hint generation**: Optimized element detection
- **Scroll performance**: Hardware-accelerated scrolling

## Compatibility and Browser Support

### Supported Browsers
- **Chrome**: Full support (primary target)
- **Edge**: Full support (Chromium-based)
- **Brave**: Full support (Chromium-based)
- **Opera**: Partial support (some API differences)

### Version Requirements
- **Manifest V3**: Chrome 88+ required
- **Service Workers**: Modern Chromium versions
- **ES6 features**: Recent browser versions needed
- **Chrome APIs**: Latest extension APIs

### Known Issues and Workarounds

#### Website Compatibility
1. **Single Page Apps**: Some SPAs may interfere with navigation
2. **Custom keyboards**: Sites with custom keyboard handlers may conflict
3. **Gaming sites**: Sites that capture all keyboard input
4. **Video players**: Full-screen video may block commands

#### Workarounds
- **Insert mode**: Use `i` to disable vim commands temporarily
- **Escape key**: Always available to return to normal mode
- **Manual focus**: Click inputs to ensure proper mode switching
- **Page refresh**: Reload if extension stops responding

## Troubleshooting Guide

### Common Issues

#### Commands Not Working
1. **Check mode**: Press `Escape` to ensure normal mode
2. **Input focus**: Click outside form fields
3. **Extension conflicts**: Disable other keyboard extensions
4. **Page loading**: Wait for page to fully load

#### Performance Issues
1. **Large pages**: Some commands may be slower on complex pages
2. **Memory usage**: Restart browser if experiencing issues
3. **Background tabs**: Extension works only in active tab
4. **Heavy sites**: Some sites may interfere with smooth operation

#### Installation Problems
1. **Developer mode**: Ensure developer mode is enabled
2. **File structure**: Verify all files are in correct locations
3. **Permissions**: Check that all required permissions are granted
4. **Browser version**: Ensure Chrome version supports Manifest V3

### Debugging Features

#### Console Logging
- **Error messages**: Check browser console for errors
- **Command feedback**: Visual messages show command execution
- **Mode indicators**: Status messages indicate current mode
- **Help system**: `?` command opens comprehensive help

#### Manual Testing
1. **Basic navigation**: Test `j/k` scrolling first
2. **Link hints**: Try `f` on a page with links
3. **Find mode**: Test `/` search functionality
4. **Tab management**: Test `t` for new tab
5. **Help access**: Verify `?` opens help page

This extension provides a comprehensive Vim navigation experience while respecting all browser security constraints and maintaining optimal performance across supported platforms.