# Pan Diary

A prototype virtual vanity for tracking Project Pan: use up beauty products, record progress, and archive empties and discards.

## Run locally

No package installation is required. From this folder:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000 in your browser.

## Project structure

- `index.html` — application structure and product forms
- `style.css` — responsive design and styling
- `app.js` — product data, filtering, progress history, SVG illustrations, and localStorage persistence

The initial collection is fictional sample data. All changes are saved in browser localStorage, not in a shared database.

## Roadmap

- Add a database and authentication (e.g. Supabase).
- Add personal product photos.
- Improve progress visualization and accessibility.
- Test with real Project Pan participants and iterate from their feedback.

## Development

The initial interactive prototype was generated with AI assistance from the Project Pan concept. Review and test the source, then commit your own changes as the project evolves.
