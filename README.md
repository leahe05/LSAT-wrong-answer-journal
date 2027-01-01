<p align="center"><img src="images/icon-192.png" width="120" alt="LSAT journal logo: a cat holding a blue LSAT book"></p>

# LSAT journal

A wrong answer journal for the LSAT. Screenshot the question you missed and it types itself out. Then retest yourself until you get it right.

**[Open LSAT journal](https://leahe05.github.io/LSAT-wrong-answer-journal/)** (free, sign in with Google)

## Watch the demo

[![Play the LSAT journal demo video](images/demo-poster.jpg)](https://leahe05.github.io/LSAT-wrong-answer-journal/video/demo.mp4)

Click the picture to play it (1 minute 18 seconds, with sound).

![The home screen: a desk with a journal, notes, calendar, practice test and stats you can click on](images/readme-desk.png)

## How it works

1. **Add a miss.** Drop in your LawHub screenshots, as many as you need, in any order. The question, passage and answer choices get typed out for you. Fix any typos and mark the right answer.
2. **Write what happened.** Say why you missed it in your own words, plus one line to remember next time.
3. **Retest.** Your misses come back as timed practice, with your notes hidden until you finish. Each time you get one right, it waits longer before coming back. Miss it again and it starts over.

## What's on the desk

- **Journal:** every question you've missed, with search and filters
- **Types:** how to handle each question type, with an example and the trap to watch for
- **Practice:** questions due today, a quick 10, or LR and RC sections at LSAT pace, with blind review
- **Week:** a study planner that also shows how many retests are due
- **Stats:** your PrepTest scores, and which question types and mistakes cost you the most
- **Notes:** blank pages with tabs for anything else

## Get the app

Click **Get the app** on the site. You don't need an app store.

- **Chrome or Edge:** click Install when the popup comes up.
- **iPhone or iPad:** tap Share, then Add to Home Screen.
- **Safari on a Mac:** click File, then Add to Dock.

## Get the Chrome extension

Click the cat on a practice question, and it goes straight into your journal without a screenshot. It works best on LawHub.

Download it and follow the steps in [`extension/`](extension/), or open **Add a miss** on the site.

## Your privacy

- Screenshots are turned into text right on your device.
- Your journal saves to your Google sign-in, so you can open it on any of your devices. Other people using the app can't see it.
- If you connect Google Calendar, the app can only see and change the "LSAT journal" calendar it makes. It can't see your other events.
- You can delete your account and everything in it from Settings at the top.
- You can download a backup any time from Settings at the top.

## For developers

It's a static site with no build step, hosted on GitHub Pages.

| File | What it does |
| --- | --- |
| `index.html` | The page itself |
| `css/style.css` | How everything looks |
| `js/app.js` | How everything works: journal, practice, week, stats and notes |
| `js/autoplan.js` | Puts due retests on the week by itself |
| `js/gcal.js` | Keeps the week planner in step with Google Calendar |
| `js/install.js` | The Get the app button's install popup |
| `firebase.js` | Google sign-in and saving (bundled Firebase) |
| `firestore.rules` | Lets each person read and write only their own journal |
| `extension/` | The Chrome extension, its code and the download |
| `ocr/` | Reads screenshots in the browser with Tesseract |
| `sw.js`, `manifest.webmanifest` | Make it installable and keep a saved copy for offline |

## Credits

The plant on the desk is adapted from a model by Rico Cilliers and Eric Chadwick, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

LSAT journal is an independent project and isn't affiliated with LSAC or LawHub.
