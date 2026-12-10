# Deploy DevCompiler

## Deploy the web app and API on Render

1. Sign in to Render and choose **New → Blueprint**.
2. Connect the GitHub account that owns this repository.
3. Select `AiwithMuzammilAyaz/DevCompiler`.
4. Render reads `render.yaml` and builds the Docker image using the root `Dockerfile`.
5. If you already have a private Piston service for C, Python, Java and the other backend-executed languages, enter its API base URL when Render asks for `PISTON_API_URL`. Enter a token only if your Piston gateway requires one. C++20 does not need these settings.
6. Deploy and wait for the service to become live.

The site and API share one origin, so the browser frontend calls `/api/execute` without a separate frontend API URL.

## Important: code execution sandbox

The Render web service hosts the frontend and API gateway. C++20 is compiled by Clang WebAssembly in the user's browser, inside a Web Worker; its source code is not sent to the backend. C, Python, Java and other backend-executed languages need a separately hosted Piston service with the required language runtimes installed.

- Keep Piston private and allow access only from the DevCompiler backend.
- Do not use an untrusted public execution endpoint for real user code.
- Apply container isolation, CPU/memory/time limits, output limits and request rate limits.
- Store credentials in Render environment variables. Never commit tokens to GitHub.

Until a Piston service is configured, backend-executed languages will show a sandbox connection error. JavaScript and C++20 run in the browser; HTML/CSS uses the sandboxed preview frame. The first C++ run downloads the compiler WebAssembly assets (about 23 MB), which the browser can cache for later runs.

## Verify deployment

After deployment, open the Render service URL:
- `/` — DevCompiler interface.
- `/api/health` — backend health check.
- `/docs` — interactive API documentation.

## Current limitations

This deployment does not yet include user accounts, saved snippets, or a managed Piston sandbox. C++20 is available through the browser WebAssembly runner. Other backend-executed languages work only when their runtimes are installed in the configured Piston service.
