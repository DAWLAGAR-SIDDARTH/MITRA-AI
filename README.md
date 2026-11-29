# Mitra AI

Voice-first, multilingual form assistance prototype.

## Run with Docker

1. Install Docker Desktop.
2. Copy `.env.example` to `.env` only if you want to configure optional services. The app works without it.
3. From this folder run:

   ```bash
   docker compose up --build
   ```

4. Open http://localhost:3000

Frontend: port 3000. API: port 8000. API health check: http://localhost:8000/health

## Prototype scope

- Upload PDF or image of a form.
- Extract text from PDFs; image OCR is a clear extension point in this first build.
- Guided mode explains common form fields.
- Assisted mode asks for details and creates a reviewable draft.
- Export the draft as a downloadable text file.
- Browser voice input/output are used where supported; text input remains available.
- No personal information is fabricated. Unknown fields are left blank.

This is a prototype, not an official government service. Verify requirements against the relevant official scheme before submitting any application.
