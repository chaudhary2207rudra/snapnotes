# SnapNotes

SnapNotes turns study notes into English AI flashcards or a hierarchical mind map. Flashcard decks can be studied with spaced review; decks save on your device and work offline. No sign-up or ads.

## Enable AI generation

The GitHub Pages app is static, so it sends notes to a separately hosted Cloudflare Worker. Deploy `worker.js` as a Cloudflare Worker, add `GEMINI_API_KEY` as a Worker secret, and set `ALLOWED_ORIGIN` to the exact GitHub Pages origin (for example, `https://chaudhary2207rudra.github.io`). Then enter the deployed HTTPS Worker URL in SnapNotes when creating a deck. The Gemini key stays on the Worker and must not be added to the page or repository.

Without a deployed Worker URL and its configuration, AI generation will not work. Notes are sent to the configured Worker for processing.
