/*
 * Minimal WASI preview1 host adapted from devtoolry/tiny-wasi-host (MIT).
 * Provides stdin/stdout/stderr, clocks, randomness and process exit only.
 * It intentionally provides no filesystem or network access.
 */
const ESUCCESS = 0, EBADF = 8, EINVAL = 28, ENOSYS = 52, ESPIPE = 70;
class WasiExit extends Error {
  constructor(code) { super('exit(' + code + ')'); this.code = code; }
}
export function createWasi({ args, stdin, write }) {
  let memory = null, stdinOffset = 0;
  const encoder = new TextEncoder();
  const decoders = { 1: new TextDecoder(), 2: new TextDecoder() };
  const argBytes = args.map(arg => encoder.encode(arg + '\0'));
  const view = () => new DataView(memory.buffer);
  const bytes = () => new Uint8Array(memory.buffer);
  function iovecs(ptr, count) {
    const dv = view(), list = [];
    for (let i = 0; i < count; i++) list.push([dv.getUint32(ptr + i * 8, true), dv.getUint32(ptr + i * 8 + 4, true)]);
    return list;
  }
  function writeStrings(list, ptrs, buf) {
    const dv = view(); let offset = buf;
    list.forEach((item, i) => { dv.setUint32(ptrs + i * 4, offset, true); bytes().set(item, offset); offset += item.length; });
    return ESUCCESS;
  }
  const wasi = {
    args_sizes_get(countPtr, sizePtr) {
      view().setUint32(countPtr, argBytes.length, true);
      view().setUint32(sizePtr, argBytes.reduce((sum, item) => sum + item.length, 0), true);
      return ESUCCESS;
    },
    args_get: (ptrs, buf) => writeStrings(argBytes, ptrs, buf),
    environ_sizes_get(countPtr, sizePtr) { view().setUint32(countPtr, 0, true); view().setUint32(sizePtr, 0, true); return ESUCCESS; },
    environ_get: () => ESUCCESS,
    fd_write(fd, iovs, count, writtenPtr) {
      if (fd !== 1 && fd !== 2) return EBADF;
      let total = 0;
      for (const [ptr, len] of iovecs(iovs, count)) { write(fd, decoders[fd].decode(bytes().subarray(ptr, ptr + len), { stream: true })); total += len; }
      view().setUint32(writtenPtr, total, true); return ESUCCESS;
    },
    fd_read(fd, iovs, count, readPtr) {
      if (fd !== 0) return EBADF;
      let total = 0;
      for (const [ptr, len] of iovecs(iovs, count)) {
        const chunk = stdin.subarray(stdinOffset, stdinOffset + len);
        bytes().set(chunk, ptr); stdinOffset += chunk.length; total += chunk.length;
        if (chunk.length < len) break;
      }
      view().setUint32(readPtr, total, true); return ESUCCESS;
    },
    fd_fdstat_get(fd, ptr) {
      if (fd > 2) return EBADF;
      const dv = view(); dv.setUint8(ptr, 2); dv.setUint16(ptr + 2, 0, true);
      dv.setBigUint64(ptr + 8, 0n, true); dv.setBigUint64(ptr + 16, 0n, true); return ESUCCESS;
    },
    fd_close: fd => fd <= 2 ? ESUCCESS : EBADF,
    fd_seek: fd => fd <= 2 ? ESPIPE : EBADF,
    fd_prestat_get: () => EBADF,
    fd_prestat_dir_name: () => EBADF,
    clock_res_get(id, ptr) { view().setBigUint64(ptr, 1000n, true); return ESUCCESS; },
    clock_time_get(id, precision, ptr) {
      if (id > 3) return EINVAL;
      const ns = id === 0 ? BigInt(Date.now()) * 1000000n : BigInt(Math.round(performance.now() * 1e6));
      view().setBigUint64(ptr, ns, true); return ESUCCESS;
    },
    random_get(ptr, len) {
      for (let offset = 0; offset < len; offset += 65536) crypto.getRandomValues(bytes().subarray(ptr + offset, ptr + Math.min(len, offset + 65536)));
      return ESUCCESS;
    },
    sched_yield: () => ESUCCESS,
    proc_exit(code) { throw new WasiExit(code); },
  };
  const imports = { wasi_snapshot_preview1: new Proxy(wasi, { get: (target, name) => target[name] ?? (() => ENOSYS) }) };
  function start(instance) {
    memory = instance.exports.memory;
    try { instance.exports._start(); return 0; }
    catch (error) { if (error instanceof WasiExit) return error.code; throw error; }
    finally {
      for (const fd of [1, 2]) { const rest = decoders[fd].decode(); if (rest) write(fd, rest); }
    }
  }
  return { imports, start };
}
