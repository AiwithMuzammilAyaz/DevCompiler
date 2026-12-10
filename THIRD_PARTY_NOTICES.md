# Third-party notices

DevCompiler's browser-side C++ runner contains code adapted from these projects:

- `frontend/engine/clang-worker.mjs`: adapted from [devtoolry/clang-in-browser](https://github.com/devtoolry/clang-in-browser).
- `frontend/engine/wasi-host.mjs`: adapted from [devtoolry/tiny-wasi-host](https://github.com/devtoolry/tiny-wasi-host).
- `frontend/assets/eh.cpp`: adapted from [devtoolry/clang-in-browser](https://github.com/devtoolry/clang-in-browser).

Both upstream projects are MIT-licensed. Their copyright and license notice is reproduced below.

## MIT License

Copyright (c) 2026 Avinash Kori

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Runtime components

- Clang/LLD WebAssembly runtime: `@yowasp/clang@21.1.4-3`, loaded from jsDelivr. YoWASP/clang is ISC-licensed.
- LLVM components: Apache-2.0 WITH LLVM-exception.
- C++ standard-library headers are provided by the Clang WASI sysroot.

The C++ runner compiles source in a browser Web Worker and executes the generated WASI module using a minimal host. The host intentionally provides no filesystem or network access to submitted programs. The worker applies an execution time limit and is terminated if the program exceeds it.
