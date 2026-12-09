# Deploy DevCompiler

## Deploy the web app and API on Render

1. Sign in to Render and choose **New → Blueprint**.
2. Connect the GitHub account that owns this repository.
3. Select `AiwithMuzammilAyaz/DevCompiler`.
4. Render reads `render.yaml` and builds the Docker image using the root `Dockerfile`.
5. If you already have a private Piston service, enter its API base URL when Render asks for `PISTON_API_URL`. Enter a token only if your Piston gateway requires one.
6. Deploy and wait for the service to become live.

The site and API share one origin, so the browser frontend calls `/api/execute` without a separate frontend API URL.

## Important: code execution sandbox

The Render web service is only the frontend/API gateway. It does **not** execute submitted C/C++/Python/Java code itself. Those languages need a separately hosted Piston service with the required language runtimes installed.

- Keep Piston private and allow access only from the DevCompiler backend.
- Do not use an untrusted public execution endpoint for real user code.
- Apply container isolation, CPU/memory/time limits, output limits and request rate limits.
- Store credentials in Render environment variables. Never commit tokens to GitHub.

Until a Piston service is configured, `GET /api/health` can report healthy, while server-side language runs will show a sandbox connection error. JavaScript runs in the browser; HTML/CSS uses the sandboxed preview frame.

## Verify deployment

After deployment, open the Render service URL:
- `/` — DevCompiler interface.
- `/api/health` — backend health check.
- `/docs` — interactive API documentation.

## Current limitations

This initial deployment does not yet include user accounts, saved snippets, or a managed compiler sandbox. The language selector lists planned runtimes; a language is executable only when its runtime is installed in the configured Piston service.
