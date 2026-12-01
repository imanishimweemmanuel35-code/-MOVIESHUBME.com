# Reelgood 🎬

A movie discovery web app — browse, filter by genre, search titles, and build your watchlist.

## Project structure

```
movies/
├── index.html   # App shell and markup
├── styles.css   # All styles
└── app.js       # Movie data and UI logic
```

## How to run

This is a plain HTML/CSS/JS project — no build step or install required.

### Option 1 — Python (recommended, works on any machine)

```bash
cd /home/emmanuel/Documents/ChatGPT/movies
python3 -m http.server 8080
```

Then open **http://localhost:8080** in your browser.  
Press `Ctrl+C` in the terminal to stop the server.

---

### Option 2 — Node.js `serve`

```bash
cd /home/emmanuel/Documents/ChatGPT/movies
npx serve .
```

Then open the URL shown in the terminal (usually **http://localhost:3000**).

---

### Option 3 — VS Code Live Server extension

1. Open the `movies/` folder in VS Code.
2. Right-click `index.html` → **Open with Live Server**.
3. The browser opens automatically and reloads on every file save.

---

### Option 4 — Open the file directly (no server)

```bash
xdg-open /home/emmanuel/Documents/ChatGPT/movies/index.html
```

> ⚠️ Some browsers block font and image requests when opening via `file://`. Use one of the server options above if anything looks broken.

## Features

- Filter movies by genre (Action, Drama, Sci-Fi, Comedy, Thriller)
- Live search by title or genre
- Click any movie card to see its details in a modal
- Add movies to your watchlist (toast notification)
- Fully responsive — works on mobile, tablet, and desktop
- Keyboard shortcut `Ctrl+K` / `⌘K` to focus the search box
