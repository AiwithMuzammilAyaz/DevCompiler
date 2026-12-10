# DevCompiler

**A clean, browser-based coding playground for learning, experimenting, and testing programs.**

DevCompiler brings a VS Code-style editor and a simple run-and-output workflow into one responsive web app.

## Highlights

- **Monaco Editor** — familiar editing experience, syntax highlighting, and line numbers.
- **C and C++20 in the browser** — compile and run C++ with Clang WebAssembly in a Web Worker. Your C++ source stays in the browser.
- **Faster repeat runs** — the C++ worker stays alive during the page session, keeping its initialized compiler and runtime ready between runs.
- **HTML/CSS preview** — view web-page code in a sandboxed preview frame.
- **JavaScript runner** — run JavaScript in a separate sandboxed browser frame.
- **Custom input** — provide standard input to supported programs.
- **Responsive interface** — dark and light themes, language selector, output console, and mobile-friendly layout.

## Live project

- **Repository:** https://github.com/AiwithMuzammilAyaz/DevCompiler
- **Live demo:** Add your deployed Render URL here.

## Supported languages

| Language | How it runs | Availability |
|---|---|---|
| HTML / CSS | Sandboxed browser preview | Browser |
| JavaScript | Sandboxed browser frame | Browser |
| C | Clang WebAssembly in a Web Worker | Browser; no Piston required |\n| C++20 | Clang WebAssembly in a Web Worker | Browser; no Piston required |
| C, Python, Java, C#, PHP, Go, Rust, SQL, Ruby, Kotlin | FastAPI gateway connected to Piston | Requires your own configured sandbox |

The language selector is a list of integrations, not a promise that every remote runtime is already configured. Until a Piston service is connected, remote languages will show a sandbox connection error.

## Getting started

### Use the deployed app

Open your Render deployment URL, choose a language, write code, and select **Run Code**. For programs that read input, open **Custom Input** and enter the values before running.

### Run locally

1. Install Python 3.10 or newer.
2. Create and activate a virtual environment from the project root.
3. Install dependencies:

   `pip install -r backend/requirements.txt`

4. Start the app:

   `uvicorn backend.app.main:app --host 0.0.0.0 --port 8000`

5. Open [http://localhost:8000](http://localhost:8000).

HTML/CSS, JavaScript, C, and C++ browser runners do not need a Piston URL.

## C++ first-run performance

The first C++ run may take longer because the browser downloads the Clang WebAssembly compiler assets (roughly 23 MB). The browser may cache those downloads. DevCompiler keeps the compiler worker and prepared C++ runtime alive between runs in the same page session, reducing repeated startup work.

If the first run is slow, keep the page open and try a small C++ program again. Clearing browser data, using a private window, or changing devices can require the assets to download again.

## Optional remote execution (Piston)

C, Python, Java, C#, PHP, Go, Rust, SQL, Ruby, and Kotlin are routed through FastAPI to a separately hosted Piston service.

Configure these environment variables on your hosting provider:

- `PISTON_API_URL` — base URL of your own Piston API.
- `PISTON_API_TOKEN` — optional token, only if your gateway requires one.

Do not put secrets in frontend code or commit them to GitHub. Do not expose an unrestricted code-execution service to the public internet. Use a properly isolated sandbox with CPU, memory, execution-time, output, and request-rate limits. FastAPI is a gateway, not the sandbox itself.

Official Piston project: https://github.com/engineer-man/piston

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health check |
| GET | `/api/languages` | List runtimes reported by the configured sandbox |
| POST | `/api/execute` | Send a program to the configured sandbox |

## Project structure

```text
DevCompiler/
├── frontend/
│   ├── engine/       # C++ WebAssembly worker and WASI host
│   ├── assets/       # C++ runtime support files
│   ├── css/
│   ├── js/
│   └── index.html
├── backend/
│   ├── app/
│   └── requirements.txt
├── Dockerfile
├── render.yaml
├── DEPLOYMENT.md
└── README.md
```

## Current limitations

- The C++ WebAssembly compiler needs an internet connection to fetch assets on a fresh browser cache.
- C++ speed depends on the device and browser; this is not a native system compiler.
- Remote languages need a separately hosted and configured Piston sandbox.
- User accounts, cloud-saved projects, and shareable snippets are not included yet.

## Roadmap

- [ ] Connect and verify a private Piston sandbox for remote languages.
- [ ] Add automated browser and API tests.
- [ ] Add save/share snippets.
- [ ] Add runtime and memory information where supported.

## Contributing

Issues and pull requests are welcome. For bug reports, include the selected language, a minimal code example, browser name, and the exact error message. Never include API tokens or other secrets.

## License

This project is released under the MIT License. See [LICENSE](LICENSE).
