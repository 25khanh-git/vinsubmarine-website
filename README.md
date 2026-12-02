# VinSubmarine website

Website of VinSubmarine, the student-led autonomous underwater vehicle (AUV) team at VinUniversity.

Plain HTML, CSS and JavaScript, no build step.

## Run locally

```bash
python -m http.server 5510
```

Then open http://localhost:5510.

## Structure

- `index.html`, `team.html`, `vehicles.html`, `competitions.html`, `support.html`, `contact.html`: the pages
- `css/style.css`: all styles (colours and sizes are CSS variables at the top)
- `js/main.js`: shared header, footer, menu, carousel, photo strip and contact details
- `assets/`: logo, mascot and photos (WebP)
