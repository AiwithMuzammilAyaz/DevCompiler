# DevCompiler

A modern browser-based coding workspace with a VS Code-style Monaco editor and a backend gateway for isolated multi-language execution.

> **Project status:** The editor, JavaScript runner, HTML/CSS preview and C++20 WebAssembly runner work in the browser. C, Python, Java and the other backend-executed languages still require a separately hosted Piston sandbox connected to FastAPI.

## Features
- Monaco Editor with syntax highlighting, line numbers and automatic layout.
- Thirteen language and preview choices: HTML/CSS, C, C++, Python, Java, JavaScript, C#, PHP, Go, Rust, SQL, Ruby and Kotlin.
- Browser-based JavaScript execution in a sandboxed iframe.
- Browser-based C++20 compilation and execution using Clang WebAssembly in a Web Worker; C++ source is not sent to the backend.
- Custom standard input field for server-executed programs.
- FastAPI backend with runtime discovery and execution gateway.
- Responsive dark interface and light theme toggle.
- Request size limits, execution timeouts and output truncation at the API boundary.

## Project structure
```text
DevCompiler/
├── frontend/
│   ├── index.html
│   ├── css/style.css
│   └── js/app.js
├── backend/
│   ├── app/main.py
│   └── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

## Run locally
1. Install Python 3.10 or newer.
2. From the repository root, create and activate a virtual environment.
3. Install dependencies: `pip install -r backend/requirements.txt`.
4. Configure the sandbox URL with the environment variables below.
5. Start the server: `uvicorn backend.app.main:app --host 0.0.0.0 --port 8000`.
6. Open `http://localhost:8000`.

## Sandbox configuration
Copy `.env.example` to `.env` and set `PISTON_API_URL` to your own Piston service, for example `http://localhost:2000/api/v2`. If the service requires a token, set `PISTON_API_TOKEN` too. Load these values using your hosting platform's environment settings; the app does not automatically parse `.env` files. These settings are not needed for C++20, which now compiles and runs in the browser using WebAssembly.

DevCompiler intentionally does not depend on the public Piston API. Host your own isolated Piston service and install the language runtimes you want to support. See the official project documentation:
- https://github.com/engineer-man/piston
- https://piston.readthedocs.io/en/latest/api-v2/

Do not expose an unauthenticated execution service to the public internet. Keep the sandbox private to the backend network, enable isolation and resource limits, and apply rate limits at the hosting layer. The FastAPI gateway is not itself a code sandbox.

## API
- `GET /api/health` — backend health check.
- `GET /api/languages` — runtimes installed on the configured sandbox.
- `POST /api/execute` — execute code through the configured sandbox.

Example request:
```json
{
  "language": "cpp",
  "code": "#include <iostream>\\nint main(){ std::cout << \\"Hello\\"; }",
  "stdin": ""
}
```

## Execution support
| Language / feature | Current implementation |
|---|---|
| HTML/CSS | Sandboxed browser preview |\n| JavaScript | Browser sandbox runner |
| C++ | Clang WebAssembly in a browser Web Worker; C++20, no Piston required |
| C, Python, Java, C#, PHP, Go, Rust, SQL, Ruby, Kotlin | FastAPI → configured Piston sandbox |

A language can run only when its runtime is installed on the configured sandbox. The language selector is a catalogue, not a claim that all runtimes are already hosted.

## Security notes
- Never execute submitted code directly on the FastAPI host.
- Keep the Piston service private to the backend network.
- Use container isolation, resource limits, request rate limits and output caps.
- Keep API tokens in hosting environment variables; never commit secrets.
- Treat code, standard input and compiler output as untrusted data.

## Roadmap
- [ ] Connect a hosted sandbox and verify installed runtimes.
- [ ] Add C WebAssembly runtime.
- [ ] Add Python WebAssembly runtime.
- [ ] Add save/share snippets and user accounts.
- [ ] Add runtime versions, execution time and memory statistics.
- [ ] Add automated tests and deployment workflow.

## License
MIT

## Deploy on Render

A Dockerfile and Render Blueprint are included. Follow [DEPLOYMENT.md](DEPLOYMENT.md) to deploy the web interface and FastAPI gateway. A separate private Piston sandbox is still required for C, Python, Java and the other backend-executed languages. C++20 now runs in the browser through a WebAssembly worker and does not require Piston.
