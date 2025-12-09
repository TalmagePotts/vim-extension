# Vim Navigation Extension

A comprehensive Chrome extension that provides invisible Vim-style keyboard navigation, replicating all Vimium functionality without any visible interface elements.

## Features

- **Complete Vim navigation**: All standard Vimium keyboard commands
- **Invisible operation**: No popup, context menu, or extension icon
- **Link hints**: Press `f` to show hints for all clickable elements
- **Find mode**: Press `/` to search within pages
- **Tab management**: Full keyboard control of tabs
- **Omnibar**: Quick access to bookmarks, history, and URLs
- **Visual and insert modes**: Complete modal editing experience
- **Marks support**: Set and jump to page positions
- **History navigation**: Keyboard shortcuts for back/forward
- **Page actions**: Reload, copy URL, zoom control
- **Advanced commands**: Frame navigation, URL editing, and more

## Keyboard Commands

### General
- Most commands support count prefixes (e.g., `5j` scrolls down 5 times).
- `Escape` - Return to normal mode from any other mode.
- `?` - Show help page.

### Navigation
- `j/k` - Scroll down/up.
- `h/l` - Scroll left/right.
- `d/u` - Scroll half page down/up.
- `gg/G` - Scroll to top/bottom of page.
- `H/L` - Navigate browser history back/forward.
- `gu` - Go up one level in the URL path.
- `gU` - Go to the root of the current domain.
- `gF` - Return to the main frame.
- `]]` / `[[` - Follow next/previous pagination links.

### Link Hints
- `f` / `F` - Open link in current tab (F for enhanced detection).
- `yf` / `yF` - Copy link URL to clipboard (yF for enhanced detection).

### Find
- `/` - Enter find mode.
- `n/N` - Navigate to next/previous match.

### Tab Management
- `t` - Open a new tab.
- `x` - Close current tab.
- `X` - Restore the last closed tab.
- `J/K` - Navigate to previous/next tab.
- `g0/g$` - Navigate to the first/last tab.
- `^` - Switch to the previously active tab.
- `yt` - Duplicate current tab.
- `T` - Open searchable tab list (Omnibar for tabs).
- `<<` / `>>` - Reorder tabs left/right.

### Omnibar
- `o`/`O` - Open URLs or search in current/new tab.
- `b`/`B` - Search bookmarks in current/new tab.

### Modes
- `i` - Enter insert mode (Vim commands disabled).
- `gi` - Focus the first input field and enter insert mode.
- `v` - Enter character-wise visual mode.
- `V` - Enter line-wise visual mode.

### Marks
- `m{a-z}` - Set a local mark at the current position (e.g., `ma`).
- `'{a-z}` - Jump to a local mark (e.g., `'a`).

### Page Actions
- `r` - Reload current page.
- `yy` - Copy current page URL to clipboard.
- `gE` - Edit current URL.
- `gs` - View source of the current page.
- `p`/`P` - Open clipboard content in current/new tab.

### Zoom Control
- `+` - Increase zoom level.
- `-` - Decrease zoom level.
- `z0` - Reset zoom level to 100%.

## Installation Instructions

### Step 1: Download Extension Files
1. Save all files to a folder named `vim-extension` on your computer
2. Ensure you have these files:
   - `manifest.json`
   - `content.js`
   - `background.js`
   - `help.html`

### Step 2: Enable Developer Mode
1. Open Chrome and go to `chrome://extensions/`
2. In the top right corner, toggle **"Developer mode"** to ON
3. You should now see additional buttons like "Load unpacked"

### Step 3: Load the Extension
1. Click the **"Load unpacked"** button
2. Navigate to and select the `vim-extension` folder you created
3. Click **"Select Folder"** (or "Open" on some systems)

### Step 4: Verify Installation
1. The extension should now appear in your extensions list
2. Navigate to any website
3. Try pressing `j` to scroll down - you should see a "Vim navigation loaded" message
4. Press `?` to open the help page and verify all commands work

### Step 5: Optional - Pin Extension (Not Required)
- The extension works completely invisibly
- No icon will appear in your toolbar (this is intentional)
- All functionality is accessed via keyboard shortcuts

## Usage Notes

- The extension automatically loads on all web pages
- Press `Escape` to return to normal mode from any other mode
- Most commands support count prefixes (e.g., `5j` scrolls down 5 times)
- The extension respects input fields - vim commands are disabled when typing in forms
- Press `i` to enter insert mode when you need to interact with web forms

## Browser Compatibility

- Works with Chrome and all Chromium-based browsers (Edge, Brave, etc.)
- Requires Chrome Extension Manifest V3 support
- Some advanced features may have limitations due to browser security restrictions

## API Limitations

Most Vimium functionality is fully implemented. However, some features have browser API limitations:

1. **Cross-domain marks**: Marks only work within the same page session
2. **System clipboard**: Some clipboard operations require user permission
3. **Frame navigation**: Limited by same-origin policy restrictions
4. **External app integration**: Cannot launch external applications
5. **Advanced omnibar**: Full search ranking may differ from Vimium

These limitations are inherent to Chrome's extension security model and affect all similar extensions.

## Troubleshooting

- **Commands not working**: Check that you're not in an input field; press `Escape` first
- **Extension not loading**: Verify all files are in the same folder and developer mode is enabled
- **Permission errors**: The extension uses minimal permissions; no additional setup needed
- **Conflicts with other extensions**: Disable other keyboard/vim extensions to avoid conflicts

## Uninstallation

1. Go to `chrome://extensions/`
2. Find "Vim Navigation Extension"
3. Click "Remove"
4. Confirm removal

The extension leaves no traces after removal.