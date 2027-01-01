# LSAT journal clipper

A Chrome extension that takes a picture of the practice question on your screen and opens it in your [LSAT journal](https://leahe05.github.io/LSAT-wrong-answer-journal/), already typed out.

## Add it to Chrome

1. Download [lsat-clipper.zip](lsat-clipper.zip) and unzip it. Put the folder somewhere you won't delete it.
2. Go to `chrome://extensions` and turn on **Developer mode** at the top right.
3. Click **Load unpacked** and choose the `lsat-clipper` folder.
4. Click the puzzle piece next to the address bar and pin the cat.

## How it works

- **Take a picture:** it finds the biggest zoom where the whole question fits, takes one picture, and puts your zoom back.
- **Draw a box:** for sites with menus or comments. It takes the picture first and opens it in its own tab, where you draw around the part you want to keep.
- **Send to my journal:** your pictures open in Add a miss, where the text is read on your device.

It only takes a picture when you click or use the shortcut (Option + Shift + S on a Mac, Alt + Shift + S on Windows). It doesn't scroll, read the page's text, or run by itself.

| File | What it does |
| --- | --- |
| `manifest.json` | Name, permissions and shortcut |
| `background.js` | Finds the zoom, takes the picture and crops it |
| `popup.html`, `popup.css`, `popup.js` | The window you see when you click the cat |
| `crop.html`, `crop.css`, `crop.js` | Shows the picture so you can draw a box on it |
| `journal.js` | Hands the pictures to the journal |

For your own study only. Not affiliated with LSAC or LawHub.
