/*
 * Browser-side C/C++ runner adapted from devtoolry/clang-in-browser (MIT).
 * Clang/LLD is loaded as WebAssembly from YoWASP; user programs compile to
 * wasm32-wasi and run in a Web Worker with a minimal WASI host.
 * No source code is sent to the DevCompiler backend.
 */
import { createWasi } from './wasi-host.mjs';

const CLANG_BASE = 'https://cdn.jsdelivr.net/npm/@yowasp/clang@21.1.4-3/';
const MAX_OUTPUT_CHARS = 100000;
const LANGUAGES = {
  c: { driver: 'clang', file: 'main.c', flags: ['-O2', '-Wall'], libs: [] },
  cpp: { driver: 'clang++', file: 'main.cpp', flags: ['-std=c++20', '-O2', '-Wall'], libs: ['eh.o'] },
};

let toolchain = null;
let runtime = null;
let written = 0;

function emit(stream, text) {
  if (!text || written >= MAX_OUTPUT_CHARS) return;
  written += text.length;
  if (written > MAX_OUTPUT_CHARS) text = text.slice(0, Math.max(0, text.length - (written - MAX_OUTPUT_CHARS))) + '\n[Output truncated]\n';
  self.postMessage({ type: 'output', stream, text });
}

function lineBuffered(stream) {
  const decoder = new TextDecoder();
  let pending = '';
  const send = text => emit(stream, text);
  const write = bytes => {
    if (!bytes) return;
    pending += decoder.decode(bytes, { stream: true });
    const end = pending.lastIndexOf('\n') + 1;
    if (end > 0) {
      send(pending.slice(0, end));
      pending = pending.slice(end);
    }
  };
  write.end = () => send(pending + decoder.decode());
  return write;
}

async function clang(driver, args, files) {
  const stdout = lineBuffered('system');
  const stderr = lineBuffered('stderr');
  try {
    return await toolchain.commands[driver](args, files, {
      stdout, stderr, decodeASCII: false,
      fetchProgress: ({ totalLength, doneLength }) => {
        if (totalLength) {
          const percent = Math.min(100, Math.floor(doneLength * 100 / totalLength));
          self.postMessage({ type: 'progress', percent });
        }
      }
    });
  } catch (error) {
    if (error instanceof toolchain.Exit) return null;
    throw error;
  } finally {
    stdout.end();
    stderr.end();
  }
}

async function fetchBytes(name) {
  const response = await fetch(new URL('../assets/' + name, import.meta.url));
  if (!response.ok) throw new Error('Could not load C++ runtime asset: ' + name + ' (HTTP ' + response.status + ')');
  return new Uint8Array(await response.arrayBuffer());
}

async function cppRuntime() {
  if (runtime) return runtime;
  const [eh, header] = await Promise.all([
    fetchBytes('eh.cpp').then(async bytes => {
      const source = new TextDecoder().decode(bytes);
      const built = await clang('clang++', ['-std=c++20', '-O2', '-c', 'eh.cpp', '-o', 'eh.o'], { 'eh.cpp': source });
      return built && built['eh.o'];
    }),
    fetchBytes('cxx20-o2.hpp').catch(() => null),
  ]);
  if (!eh) throw new Error('Could not prepare the C++ runtime.');
  runtime = { 'eh.o': eh };
  if (header) runtime.include = { bits: { 'stdc++.h': new TextDecoder().decode(header) } };
  return runtime;
}

async function compileProgram(language, code) {
  const config = LANGUAGES[language];
  if (!config) throw new Error('This browser compiler does not support the selected language.');
  const { driver, file, flags, libs } = config;
  const files = { [file]: code };
  if (language === 'cpp') Object.assign(files, await cppRuntime());
  const include = language === 'cpp' && files.include ? ['-isystem', '/include'] : [];
  const args = [...flags, ...include, '-fno-color-diagnostics', file, ...libs, '-Wl,--max-memory=268435456', '-o', 'main.wasm'];
  const output = await clang(driver, args, files);
  return output && output['main.wasm'];
}

self.onmessage = async event => {
  if (!event.data || event.data.type !== 'run') return;
  written = 0;
  try {
    self.postMessage({ type: 'status', status: 'loading' });
    if (!toolchain) toolchain = await import(CLANG_BASE + 'gen/bundle.js');
    self.postMessage({ type: 'status', status: 'compiling' });
    emit('system', 'Compiling ' + (language === 'c' ? 'C' : 'C++20') + ' with Clang WebAssembly…\n');
    const language = String(event.data.language || 'cpp');
    const binary = await compileProgram(language, String(event.data.code || ''));
    if (!binary) {
      emit('system', 'Compilation failed. Check the compiler messages above.\n');
      self.postMessage({ type: 'done', exitCode: 1 });
      return;
    }
    const program = await WebAssembly.compile(binary);
    const wasi = createWasi({
      args: ['main'],
      stdin: new TextEncoder().encode(String(event.data.stdin || '')),
      write: (fd, text) => emit(fd === 2 ? 'stderr' : 'stdout', text),
    });
    const instance = await WebAssembly.instantiate(program, wasi.imports);
    self.postMessage({ type: 'status', status: 'running' });
    const exitCode = wasi.start(instance);
    self.postMessage({ type: 'done', exitCode });
  } catch (error) {
    const message = error && error.message ? error.message : String(error);
    emit('stderr', message + '\n');
    self.postMessage({ type: 'done', exitCode: 1 });
  }
};
