(() => {
  const pdfJsRoot = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';
  let database;
  let renderer;
  let writer;

  function openDatabase() {
    database ??= new Promise((resolve, reject) => {
      const request = indexedDB.open('vocabularies-notes', 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('documents', { keyPath: 'id' });
        request.result.createObjectStore('reading', { keyPath: 'id' });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    }).catch(error => {
      database = null;
      throw error;
    });
    return database;
  }

  async function transaction(stores, mode, run) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      let result;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error ?? new Error('Notes transaction aborted'));
      run(tx, value => { result = value; });
    });
  }

  const read = (store, id) => transaction([store], 'readonly', (tx, done) => {
    const request = tx.objectStore(store).get(id);
    request.onsuccess = () => done(request.result);
  });

  // Store images separately from drafts so ink saves never copy the cover.
  const coverKey = id => 'cover:' + id;

  async function updateReading(id, changes) {
    await transaction(['documents', 'reading'], 'readwrite', tx => {
      const exists = tx.objectStore('documents').getKey(id);
      exists.onsuccess = () => {
        if (exists.result === undefined) return;
        const store = tx.objectStore('reading');
        const request = store.get(id);
        request.onsuccess = () => store.put({ id, ...request.result, ...changes });
      };
    });
  }

  function pdfRenderer() {
    renderer ??= import(pdfJsRoot + 'legacy/build/pdf.min.mjs').then(pdf => {
      pdf.GlobalWorkerOptions.workerSrc = pdfJsRoot + 'legacy/build/pdf.worker.min.mjs';
      return pdf;
    }).catch(error => { renderer = null; throw error; });
    return renderer;
  }

  async function withPdf(bytes, action) {
    const pdf = await pdfRenderer();
    const task = pdf.getDocument({
      data: bytes.slice(),
      isEvalSupported: false,
      cMapUrl: pdfJsRoot + 'cmaps/',
      cMapPacked: true,
      standardFontDataUrl: pdfJsRoot + 'standard_fonts/',
    });
    try {
      return await action(await task.promise);
    } finally {
      await task.destroy();
    }
  }

  async function documentFor(id) {
    const document = await read('documents', id);
    if (!document) throw new Error('PDF was removed');
    return document;
  }

  function pdfWriter() {
    writer ??= import('https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/+esm')
      .catch(error => { writer = null; throw error; });
    return writer;
  }

  async function annotatedPdf(bytes, inkPages, ruling, strokesForPage) {
    if (!ruling && inkPages.length === 0) return bytes;
    const {
      PDFDocument, rgb, LineCapStyle, LineJoinStyle, pushGraphicsState,
      popGraphicsState, setStrokingColor, setLineWidth, setLineCap, setLineJoin,
      moveTo, lineTo, appendBezierCurve, closePath, stroke: strokePath,
    } = await pdfWriter();
    const pdf = await PDFDocument.load(bytes);
    const pages = ruling ? pdf.getPageIndices() : inkPages;
    for (const index of pages) {
      const page = pdf.getPage(index);
      const crop = page.getCropBox();
      const media = page.getMediaBox();
      const x = Math.max(crop.x, media.x);
      const y = Math.max(crop.y, media.y);
      const width = Math.min(crop.x + crop.width, media.x + media.width) - x;
      const height = Math.min(crop.y + crop.height, media.y + media.height) - y;
      const box = width > 0 && height > 0 ? { x, y, width, height } : media;
      const rotation = (page.getRotation().angle % 360 + 360) % 360;
      const rotated = rotation === 90 || rotation === 270;
      const visibleWidth = rotated ? box.height : box.width;
      const visibleHeight = rotated ? box.width : box.height;
      function point(u, v) {
        let horizontal = u;
        let vertical = 1 - v;
        if (rotation === 90) [horizontal, vertical] = [v, u];
        if (rotation === 180) [horizontal, vertical] = [1 - u, v];
        if (rotation === 270) [horizontal, vertical] = [1 - v, 1 - u];
        return { x: box.x + horizontal * box.width, y: box.y + vertical * box.height };
      }
      if (ruling) {
        const aspect = visibleWidth / visibleHeight;
        const top = ruling.top * aspect;
        const step = ruling.spacing * aspect;
        const color = rgb(ruling.gray, ruling.gray, ruling.gray);
        for (let line = top; line <= 1 - top; line += step) {
          page.drawLine({
            start: point(ruling.inset, line),
            end: point(1 - ruling.inset, line),
            thickness: visibleWidth * ruling.thickness,
            color,
          });
        }
      }
      const strokes = JSON.parse(strokesForPage(index, visibleWidth, visibleHeight));
      for (const stroke of strokes) {
        const size = Math.min(box.width, box.height) * stroke.width;
        const color = rgb(((stroke.rgb >> 16) & 255) / 255, ((stroke.rgb >> 8) & 255) / 255, (stroke.rgb & 255) / 255);
        if (stroke.dot) {
          page.drawCircle({ ...point(...stroke.dot), size: size / 2, color });
          continue;
        }
        const operators = [
          pushGraphicsState(), setStrokingColor(color), setLineWidth(size),
          setLineCap(LineCapStyle.Round), setLineJoin(LineJoinStyle.Round),
        ];
        let current;
        for (const [command, u, v, endU, endV] of stroke.path) {
          if (command === 'Z') {
            operators.push(closePath());
            continue;
          }
          const position = point(u, v);
          if (command === 'Q') {
            // PDF represents a quadratic segment as an equivalent cubic Bézier.
            const end = point(endU, endV);
            operators.push(appendBezierCurve(
              current.x + (position.x - current.x) * 2 / 3,
              current.y + (position.y - current.y) * 2 / 3,
              end.x + (position.x - end.x) * 2 / 3,
              end.y + (position.y - end.y) * 2 / 3,
              end.x, end.y,
            ));
            current = end;
          } else {
            operators.push(command === 'M' ? moveTo(position.x, position.y) : lineTo(position.x, position.y));
            current = position;
          }
        }
        operators.push(strokePath(), popGraphicsState());
        for (let i = 0; i < operators.length; i += 512) {
          page.pushOperators(...operators.slice(i, i + 512));
        }
      }
    }
    return pdf.save();
  }

  function replaceDocument(record, changes) {
    return transaction(['documents'], 'readwrite', tx => {
      const documents = tx.objectStore('documents');
      const current = documents.get(record.id);
      current.onsuccess = () => {
        if (current.result?.revision !== record.revision) {
          tx.abort();
          return;
        }
        documents.put({ ...current.result, ...changes, revision: record.revision + 1 });
      };
    });
  }

  globalThis.vocabularyNotes = {
    list: () => transaction(['documents'], 'readonly', (tx, done) => {
      const request = tx.objectStore('documents').openCursor();
      const files = [];
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return done(JSON.stringify(files));
        const { id, name, pages, createdInNotes = false } = cursor.value;
        files.push({ id, name, pages, createdInNotes });
        cursor.continue();
      };
    }),
    async add(name, bytes, createdInNotes = false) {
      const pages = await withPdf(bytes, pdf => pdf.numPages);
      if (pages < 1) throw new Error('PDF has no pages');
      const id = crypto.randomUUID();
      await transaction(['documents'], 'readwrite', tx => {
        tx.objectStore('documents').add({ id, name, pages, bytes, createdInNotes, revision: 0 });
      });
      return id;
    },
    async state(id) {
      return JSON.stringify(await read('reading', id) ?? {});
    },
    rememberPage: (id, page) => updateReading(id, { page }),
    rememberZoom: (id, zoom) => updateReading(id, { zoom }),
    rememberView: (id, view) => updateReading(id, JSON.parse(view)),
    rename: (id, name) => transaction(['documents'], 'readwrite', tx => {
      const store = tx.objectStore('documents');
      const request = store.get(id);
      request.onsuccess = () => {
        if (!request.result) {
          tx.abort();
          return;
        }
        store.put({ ...request.result, name });
      };
    }),
    draft: (id, ink) => updateReading(id, { ink: JSON.parse(ink) }),
    async readCover(id) {
      return (await read('reading', coverKey(id)))?.bytes ?? null;
    },
    writeCover: (id, bytes) => transaction(['documents', 'reading'], 'readwrite', tx => {
      const exists = tx.objectStore('documents').getKey(id);
      exists.onsuccess = () => {
        if (exists.result === undefined) {
          tx.abort();
          return;
        }
        const store = tx.objectStore('reading');
        const key = coverKey(id);
        if (bytes == null) store.delete(key);
        else store.put({ id: key, bytes });
      };
    }),
    remove: id => transaction(['documents', 'reading'], 'readwrite', tx => {
      tx.objectStore('documents').delete(id);
      tx.objectStore('reading').delete(id);
      tx.objectStore('reading').delete(coverKey(id));
    }),
    async preview(id, index, longestSide, darkPaper = false) {
      const { bytes, createdInNotes } = await documentFor(id);
      return withPdf(bytes, async pdf => {
        const page = await pdf.getPage(index + 1);
        const full = page.getViewport({ scale: 1 });
        const pixels = Math.min(Math.max(longestSide ?? 1600, 1), 4096);
        const viewport = page.getViewport({ scale: pixels / Math.max(full.width, full.height) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        try {
          await page.render({
            canvasContext: canvas.getContext('2d', { alpha: false }),
            viewport,
            background: darkPaper && createdInNotes ? 'black' : 'white',
          }).promise;
          const blob = await new Promise((resolve, reject) => {
            canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Cannot render PDF')), 'image/png');
          });
          return { bytes: new Uint8Array(await blob.arrayBuffer()), ratio: viewport.width / viewport.height };
        } finally {
          canvas.width = canvas.height = 0;
        }
      });
    },
    async appendBlankPage(id) {
      const record = await documentFor(id);
      const { PDFDocument, PageSizes } = await pdfWriter();
      const pdf = await PDFDocument.load(record.bytes);
      pdf.addPage(PageSizes.A4);
      const pages = pdf.getPageCount();
      await replaceDocument(record, { bytes: await pdf.save(), pages });
      return pages;
    },
    async download(id, inkPages, ruling, strokesForPage) {
      const record = await documentFor(id);
      const bytes = await annotatedPdf(
        record.bytes, inkPages, ruling && record.createdInNotes ? JSON.parse(ruling) : null, strokesForPage,
      );
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = record.name;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    },
  };
})();
