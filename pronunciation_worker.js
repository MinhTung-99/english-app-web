import {
  WASI,
  File,
  OpenFile,
  ConsoleStdout,
  PreopenDirectory,
} from 'https://cdn.jsdelivr.net/npm/@bjorn3/browser_wasi_shim@0.4.2/+esm';

const fliteUrl = 'https://cdn.jsdelivr.net/npm/@echogarden/flite-wasi@0.1.1/flite.wasm';
let flite;
let latest;

async function loadFlite() {
  const response = await fetch(fliteUrl);
  if (!response.ok) throw new Error('Could not load the pronunciation engine');
  return WebAssembly.compile(await response.arrayBuffer());
}

self.onmessage = async ({data: {id, text}}) => {
  latest = id;
  try {
    flite ??= loadFlite().catch(error => {
      flite = null;
      throw error;
    });
    const module = await flite;
    if (id !== latest) return;

    const directory = new PreopenDirectory('.', new Map());
    const stdout = ConsoleStdout.lineBuffered(() => {});
    const wasi = new WASI(
      ['flite', '-voice', 'slt', '-t', text, '-o', 'pronunciation.wav'],
      [],
      [new OpenFile(new File([])), stdout, stdout, directory],
    );
    const instance = await WebAssembly.instantiate(module, {
      wasi_snapshot_preview1: wasi.wasiImport,
    });
    const exitCode = wasi.start(instance);
    const bytes = directory.dir.contents.get('pronunciation.wav')?.data;
    if (exitCode !== 0 || !bytes || bytes.length <= 44) {
      throw new Error('Could not generate pronunciation');
    }
    if (id === latest) self.postMessage({id, bytes}, [bytes.buffer]);
  } catch (error) {
    if (id === latest) self.postMessage({id, error: true});
  }
};
