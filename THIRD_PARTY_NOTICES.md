# Third-party notices

DevCompiler's browser-side C++ runner includes code adapted from these MIT-licensed projects:

- `frontend/engine/clang-worker.mjs`: adapted from [devtoolry/clang-in-browser](https://github.com/devtoolry/clang-in-browser), MIT.
- `frontend/engine/wasi-host.mjs`: adapted from [devtoolry/tiny-wasi-host](https://github.com/devtoolry/tiny-wasi-host), MIT.
- `frontend/assets/eh.cpp`: adapted from [devtoolry/clang-in-browser](https://github.com/devtoolry/clang-in-browser), MIT.

The compiler is downloaded at runtime from `@yowasp/clang@21.1.4-3` via jsDelivr. YoWASP/clang is ISC-licensed; LLVM components are Apache-2.0 WITH LLVM-exception. The runtime package and its upstream notices remain subject to their own licenses.

The C++ runner uses a restricted WASI host: no filesystem or network access is provided to submitted programs. The worker is terminated after its execution time limit.
