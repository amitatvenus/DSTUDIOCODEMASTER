(() => {
  const byId = id => document.getElementById(id);
  const notify = message => typeof showToast === 'function' ? showToast(message) : window.alert(message);
  const safe = value => String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
  const normalize = value => String(value || '').trim().toUpperCase().replace(/\s+/g, ' ');
  const storageKey = 'codemasterLiteratureRecords';
  const counterKey = 'codemasterLiteratureCounter';
  const generationLockKey = 'codemasterLiteratureGenerationLock';
  const generationAuditKey = 'codemasterLiteratureGenerationAudit';
  const appearanceKey = 'codemasterAppearance';
  const legacyAppearanceKey = 'codemasterLiteratureAppearance';
  const permanentBaseUrl = (localStorage.getItem('codemasterLiteratureBaseUrl') || 'https://company-domain.com/literature').replace(/\/+$/, '');
  let literatureRecords = [];
  let selectedLiteratureId = '';
  let duplicateLiteratureId = '';
  let replacementLiteratureId = '';

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) literatureRecords = saved;
  } catch {}

  const refreshLiteratureFromStorage = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(saved)) literatureRecords = saved;
    } catch {}
    return literatureRecords;
  };
  const persistLiterature = () => localStorage.setItem(storageKey, JSON.stringify(literatureRecords));
  const appendLiteratureGenerationAudit = entry => {
    let audit = [];
    try {
      const saved = JSON.parse(localStorage.getItem(generationAuditKey));
      if (Array.isArray(saved)) audit = saved;
    } catch {}
    audit.unshift({timestamp: new Date().toISOString(), ...entry});
    localStorage.setItem(generationAuditKey, JSON.stringify(audit.slice(0, 1000)));
  };
  const acquireLiteratureGenerationLock = () => {
    const now = Date.now();
    try {
      const existing = JSON.parse(localStorage.getItem(generationLockKey));
      if (existing?.expiresAt > now) throw new Error('Another Literature QR is being generated. Please wait a moment and try again.');
    } catch (error) {
      if (error.message?.startsWith('Another Literature QR')) throw error;
    }
    const token = `${now}-${Math.random().toString(36).slice(2)}`;
    localStorage.setItem(generationLockKey, JSON.stringify({token, expiresAt: now + 60000}));
    const saved = JSON.parse(localStorage.getItem(generationLockKey) || '{}');
    if (saved.token !== token) throw new Error('Another Literature QR generation started first. Please try again.');
    return token;
  };
  const releaseLiteratureGenerationLock = token => {
    try {
      const saved = JSON.parse(localStorage.getItem(generationLockKey));
      if (saved?.token === token) localStorage.removeItem(generationLockKey);
    } catch {}
  };
  const applyLiteratureAppearance = theme => {
    const allowed = ['validity', 'ocean', 'violet', 'sunrise', 'mint-light', 'sky-light', 'lavender-light', 'peach-light'];
    const selected = allowed.includes(theme) ? theme : 'validity';
    document.body.dataset.literatureTheme = selected;
    localStorage.setItem(appearanceKey, selected);
    localStorage.setItem(legacyAppearanceKey, selected);
    document.querySelectorAll('[data-literature-theme]').forEach(button => button.classList.toggle('active', button.dataset.literatureTheme === selected));
    return selected;
  };
  const recordById = id => literatureRecords.find(record => record.id === id);
  const displayDate = timestamp => timestamp ? new Date(timestamp).toLocaleString('en-GB') : '—';
  const downloadFile = (blob, name) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  };

  const openLiteratureDb = () => new Promise((resolve, reject) => {
    const request = indexedDB.open('CodeMasterLiterature', 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('files')) request.result.createObjectStore('files', {keyPath: 'key'});
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Literature storage could not be opened'));
  });
  const putLiteraturePdf = async (key, file) => {
    const db = await openLiteratureDb();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction('files', 'readwrite');
      transaction.objectStore('files').put({key, blob: file, fileName: file.name, savedAt: new Date().toISOString()});
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('PDF could not be saved'));
    });
    db.close();
  };
  const getLiteraturePdf = async key => {
    const db = await openLiteratureDb();
    const result = await new Promise((resolve, reject) => {
      const request = db.transaction('files', 'readonly').objectStore('files').get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('PDF could not be read'));
    });
    db.close();
    return result;
  };
  const validatePdf = async file => {
    if (!file || (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf')) throw new Error('Choose a PDF literature file');
    if (!file.size) throw new Error('The selected PDF file is empty');
    const signatureArea = await file.slice(0, 1024).text();
    if (!signatureArea.includes('%PDF-')) throw new Error('The selected file does not contain a valid PDF signature');
    return true;
  };
  const setLiteratureFormMessage = (id, message = '', type = '') => {
    const element = byId(id);
    element.textContent = message;
    element.className = `literature-form-message${message ? ` show ${type}` : ''}`;
  };
  const runLiteratureAction = async (button, messageId, workingText, action) => {
    const previousText = button.textContent;
    button.disabled = true;
    button.textContent = workingText;
    setLiteratureFormMessage(messageId, workingText, 'working');
    window.SurbhiAI?.thinking(workingText.replace('…', '… '));
    try {
      await action();
      window.SurbhiAI?.done('DONE RIGHT', workingText.toLowerCase().includes('replacing') ? 'Literature updated successfully. The permanent QR remains unchanged.' : 'Permanent Literature QR created and saved successfully.');
      return true;
    } catch (error) {
      setLiteratureFormMessage(messageId, error.message || 'The operation could not be completed', 'error');
      window.SurbhiAI?.warning(error.message || 'The operation could not be completed. Please recheck this step.');
      return false;
    } finally {
      button.disabled = false;
      button.textContent = previousText;
    }
  };

  // Fixed Version 6 / Error Correction M QR encoder. Capacity is sufficient for permanent literature URLs.
  const qrMatrix = text => {
    const bytes = [...new TextEncoder().encode(text)];
    if (bytes.length > 106) throw new Error('The permanent QR URL is too long');
    const exp = new Array(512), log = new Array(256);
    let value = 1;
    for (let index = 0; index < 255; index++) {
      exp[index] = value;
      log[value] = index;
      value <<= 1;
      if (value & 0x100) value ^= 0x11d;
    }
    for (let index = 255; index < 512; index++) exp[index] = exp[index - 255];
    const multiply = (left, right) => !left || !right ? 0 : exp[log[left] + log[right]];
    const polynomialMultiply = (left, right) => {
      const result = new Array(left.length + right.length - 1).fill(0);
      left.forEach((a, aIndex) => right.forEach((b, bIndex) => result[aIndex + bIndex] ^= multiply(a, b)));
      return result;
    };
    let generator = [1];
    for (let index = 0; index < 16; index++) generator = polynomialMultiply(generator, [1, exp[index]]);
    const errorCorrection = data => {
      const working = data.concat(new Array(16).fill(0));
      for (let index = 0; index < data.length; index++) {
        const factor = working[index];
        if (!factor) continue;
        for (let offset = 0; offset < generator.length; offset++) working[index + offset] ^= multiply(generator[offset], factor);
      }
      return working.slice(data.length);
    };
    const bits = [];
    const pushBits = (number, length) => {
      for (let bit = length - 1; bit >= 0; bit--) bits.push((number >>> bit) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    bytes.forEach(byte => pushBits(byte, 8));
    const capacityBits = 108 * 8;
    for (let index = 0; index < Math.min(4, capacityBits - bits.length); index++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    const dataCodewords = [];
    for (let index = 0; index < bits.length; index += 8) dataCodewords.push(Number.parseInt(bits.slice(index, index + 8).join(''), 2));
    let pad = true;
    while (dataCodewords.length < 108) {
      dataCodewords.push(pad ? 0xec : 0x11);
      pad = !pad;
    }
    const blocks = Array.from({length: 4}, (_, block) => dataCodewords.slice(block * 27, block * 27 + 27));
    const corrections = blocks.map(errorCorrection);
    const codewords = [];
    for (let column = 0; column < 27; column++) blocks.forEach(block => codewords.push(block[column]));
    for (let column = 0; column < 16; column++) corrections.forEach(block => codewords.push(block[column]));
    const size = 41;
    const modules = Array.from({length: size}, () => Array(size).fill(null));
    const set = (row, column, dark) => {
      if (row >= 0 && column >= 0 && row < size && column < size) modules[row][column] = Boolean(dark);
    };
    const finder = (top, left) => {
      for (let row = -1; row <= 7; row++) for (let column = -1; column <= 7; column++) {
        const inside = row >= 0 && row <= 6 && column >= 0 && column <= 6;
        const dark = inside && (row === 0 || row === 6 || column === 0 || column === 6 || (row >= 2 && row <= 4 && column >= 2 && column <= 4));
        set(top + row, left + column, dark);
      }
    };
    finder(0, 0);
    finder(0, size - 7);
    finder(size - 7, 0);
    for (let index = 8; index < size - 8; index++) {
      if (modules[6][index] === null) set(6, index, index % 2 === 0);
      if (modules[index][6] === null) set(index, 6, index % 2 === 0);
    }
    const alignments = [6, 34];
    alignments.forEach(row => alignments.forEach(column => {
      if (modules[row][column] !== null) return;
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(row + y, column + x, Math.max(Math.abs(x), Math.abs(y)) !== 1);
    }));
    const formatPositions = [];
    for (let index = 0; index < 15; index++) {
      const vertical = index < 6 ? [index, 8] : index < 8 ? [index + 1, 8] : [size - 15 + index, 8];
      const horizontal = index < 8 ? [8, size - index - 1] : index < 9 ? [8, 15 - index] : [8, 15 - index - 1];
      formatPositions.push([vertical, horizontal]);
      set(vertical[0], vertical[1], false);
      set(horizontal[0], horizontal[1], false);
    }
    set(size - 8, 8, true);
    let byteIndex = 0, bitIndex = 7, row = size - 1, direction = -1;
    for (let column = size - 1; column > 0; column -= 2) {
      if (column === 6) column--;
      while (true) {
        for (let offset = 0; offset < 2; offset++) {
          const targetColumn = column - offset;
          if (modules[row][targetColumn] !== null) continue;
          let dark = byteIndex < codewords.length && ((codewords[byteIndex] >>> bitIndex) & 1) === 1;
          if ((row + targetColumn) % 2 === 0) dark = !dark;
          modules[row][targetColumn] = dark;
          bitIndex--;
          if (bitIndex < 0) {
            byteIndex++;
            bitIndex = 7;
          }
        }
        row += direction;
        if (row < 0 || row >= size) {
          row -= direction;
          direction = -direction;
          break;
        }
      }
    }
    const formatBits = 0x5412; // Error correction M, mask pattern 0.
    formatPositions.forEach(([vertical, horizontal], index) => {
      const dark = ((formatBits >>> index) & 1) === 1;
      set(vertical[0], vertical[1], dark);
      set(horizontal[0], horizontal[1], dark);
    });
    set(size - 8, 8, true);
    return modules;
  };
  const qrSvg = (text, title = 'Literature QR Code') => {
    const matrix = qrMatrix(text), quiet = 4, total = matrix.length + quiet * 2;
    const path = [];
    matrix.forEach((row, y) => row.forEach((dark, x) => {
      if (dark) path.push(`M${x + quiet} ${y + quiet}h1v1h-1z`);
    }));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" role="img" aria-label="${safe(title)}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#fff"/><path d="${path.join('')}" fill="#000"/></svg>`;
  };
  const qrPngBlob = (text, size = 2048) => new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      const context = canvas.getContext('2d');
      context.imageSmoothingEnabled = false;
      context.drawImage(image, 0, 0, size, size);
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG could not be created')), 'image/png');
    };
    image.onerror = () => reject(new Error('QR preview could not be rendered'));
    image.src = URL.createObjectURL(new Blob([qrSvg(text)], {type: 'image/svg+xml'}));
  });
  const qrPdfBlob = text => {
    const matrix = qrMatrix(text), quiet = 4, unit = 10, total = matrix.length + quiet * 2, pageSize = total * unit, rectangles = [];
    matrix.forEach((row, y) => row.forEach((dark, x) => {
      if (dark) rectangles.push(`${(x + quiet) * unit} ${(total - y - quiet - 1) * unit} ${unit} ${unit} re f`);
    }));
    const content = `0 0 0 rg\n${rectangles.join('\n')}`;
    const objects = [
      '',
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageSize} ${pageSize}] /Contents 4 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`
    ];
    let pdf = '%PDF-1.4\n', offsets = [0];
    for (let index = 1; index < objects.length; index++) {
      offsets[index] = pdf.length;
      pdf += `${index} 0 obj\n${objects[index]}\nendobj\n`;
    }
    const xref = pdf.length;
    pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
    for (let index = 1; index < objects.length; index++) pdf += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`;
    pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return new Blob([pdf], {type: 'application/pdf'});
  };

  const updateArtworkOptions = () => {
    let serials = [];
    try {
      if (typeof records !== 'undefined' && Array.isArray(records)) serials = records.filter(record => !record.deleted).map(record => record.serial);
    } catch {}
    byId('artworkCodeOptions').innerHTML = [...new Set(serials)].map(serial => `<option value="${safe(serial)}"></option>`).join('');
  };
  const renderLiteratureStats = () => {
    const recentLimit = Date.now() - 30 * 86400000;
    byId('literatureTotalStat').textContent = literatureRecords.length;
    byId('literatureActiveStat').textContent = literatureRecords.filter(record => record.status !== 'Inactive').length;
    byId('literatureUpdatedStat').textContent = literatureRecords.filter(record => record.version > 1).length;
    byId('literatureRecentStat').textContent = literatureRecords.filter(record => Date.parse(record.updatedAt) >= recentLimit).length;
  };
  const filteredLiteratureRecords = () => {
    const artwork = normalize(byId('literatureArtworkSearch').value);
    const item = normalize(byId('literatureItemSearch').value);
    const qr = normalize(byId('literatureQrSearch').value);
    return literatureRecords.filter(record => {
      const checks = [];
      if (artwork) checks.push(normalize(record.artworkCode).includes(artwork));
      if (item) checks.push(normalize(record.itemName).includes(item));
      if (qr) checks.push(normalize(record.id).includes(qr));
      return checks.length ? checks.some(Boolean) : true;
    }).sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt));
  };
  const statusOptions = record => ['Active', 'Literature Updated', 'Inactive'].map(status => `<option ${record.status === status ? 'selected' : ''}>${status}</option>`).join('');
  const renderLiteratureTable = () => {
    const found = filteredLiteratureRecords();
    byId('literatureResultCount').textContent = `${found.length} record${found.length === 1 ? '' : 's'}`;
    byId('literatureTableBody').innerHTML = found.length ? found.map(record => {
      const statusClass = record.status === 'Literature Updated' ? 'updated' : record.status === 'Inactive' ? 'inactive' : '';
      return `<tr data-literature-id="${record.id}"><td>${safe(record.id)}</td><td>${safe(record.artworkCode)}</td><td>${safe(record.itemName)}</td><td>V${record.version}</td><td>${safe(displayDate(record.updatedAt))}</td><td><select class="literature-status-select ${statusClass}" data-literature-status="${record.id}">${statusOptions(record)}</select></td><td><div class="literature-table-actions"><button data-literature-action="view" data-id="${record.id}">View</button><button data-literature-action="download" data-id="${record.id}">Download</button><button data-literature-action="replace" data-id="${record.id}">Replace</button><button data-literature-action="history" data-id="${record.id}">History</button></div></td></tr>`;
    }).join('') : '<tr><td class="literature-empty-row" colspan="7">No Literature QR records found.</td></tr>';
  };
  const renderSelectedLiterature = () => {
    const record = recordById(selectedLiteratureId);
    byId('literatureEmptyPreview').classList.toggle('hidden', Boolean(record));
    byId('literatureSelectedPreview').classList.toggle('hidden', !record);
    if (!record) return;
    byId('selectedLiteratureQrId').textContent = record.id;
    byId('selectedLiteratureStatus').textContent = record.status;
    byId('literatureQrPreview').innerHTML = qrSvg(record.url, `${record.id} Literature QR Code`);
    byId('selectedLiteratureArtwork').textContent = record.artworkCode;
    byId('selectedLiteratureItem').textContent = record.itemName;
    byId('selectedLiteratureFile').textContent = record.currentFile.name;
    byId('selectedLiteratureVersion').textContent = `V${record.version} · ${displayDate(record.updatedAt)}`;
    byId('selectedLiteratureUrl').textContent = record.url;
  };
  const renderLiterature = () => {
    renderLiteratureStats();
    renderLiteratureTable();
    renderSelectedLiterature();
    updateArtworkOptions();
  };
  const selectLiterature = id => {
    selectedLiteratureId = id;
    renderSelectedLiterature();
  };
  const nextLiteratureId = () => {
    let counter = Number.parseInt(localStorage.getItem(counterKey) || '0', 10);
    do counter++; while (literatureRecords.some(record => record.id === `LQR${String(counter).padStart(6, '0')}`));
    return {id: `LQR${String(counter).padStart(6, '0')}`, counter};
  };
  const closeDialog = name => {
    const dialogs = {create: 'createLiteratureDialog', replace: 'replaceLiteratureDialog', history: 'literatureHistoryDialog', duplicate: 'duplicateLiteratureDialog', appearance: 'literatureAppearanceDialog'};
    const dialog = byId(dialogs[name]);
    if (dialog?.open) dialog.close();
  };
  const resetCreateDialog = () => {
    byId('literatureArtworkInput').value = '';
    byId('literatureItemInput').value = '';
    byId('literaturePdfInput').value = '';
    byId('literaturePdfName').textContent = 'No file selected';
    setLiteratureFormMessage('literatureCreateMessage');
  };
  const openReplaceDialog = id => {
    const record = recordById(id);
    if (!record) return;
    replacementLiteratureId = id;
    byId('replaceLiteratureRecord').value = `${record.id} · ${record.artworkCode} · Current V${record.version}`;
    byId('replacementPdfInput').value = '';
    byId('replacementPdfName').textContent = 'No file selected';
    setLiteratureFormMessage('literatureReplaceMessage');
    byId('replaceLiteratureDialog').showModal();
  };
  const openHistoryDialog = id => {
    const record = recordById(id);
    if (!record) return;
    byId('literatureHistoryTitle').textContent = `${record.id} · Revision History`;
    byId('literatureHistoryBody').innerHTML = [...record.history].reverse().map(entry => `<tr><td>${safe(entry.version)}</td><td>${safe(displayDate(entry.timestamp))}</td><td>${safe(entry.artworkCode)}</td><td>${safe(entry.itemName)}</td><td>${safe(entry.fileName || '—')}</td><td>${safe(entry.action)}</td><td>${safe(entry.previousVersion || '—')}</td><td>${safe(entry.newVersion || entry.version)}</td><td>${safe(entry.updatedBy)}</td></tr>`).join('');
    byId('literatureHistoryDialog').showModal();
  };
  const viewCurrentLiterature = async id => {
    const record = recordById(id);
    if (!record) return;
    const newWindow = window.open('about:blank', '_blank');
    try {
      const stored = await getLiteraturePdf(record.currentFile.key);
      if (!stored?.blob) throw new Error('The PDF file is not available in this browser');
      const url = URL.createObjectURL(stored.blob);
      if (newWindow) {
        newWindow.location.href = url;
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } else {
        downloadFile(stored.blob, stored.fileName);
        notify('Pop-up blocked · PDF downloaded instead');
      }
    } catch (error) {
      if (newWindow) newWindow.close();
      notify(error.message);
    }
  };
  const downloadLiteratureQr = async (id, format) => {
    const record = recordById(id);
    if (!record) return;
    try {
      if (format === 'svg') downloadFile(new Blob([qrSvg(record.url)], {type: 'image/svg+xml'}), `${record.id}_${record.artworkCode.replace(/[^A-Z0-9]+/gi, '-')}.svg`);
      else if (format === 'pdf') downloadFile(qrPdfBlob(record.url), `${record.id}_${record.artworkCode.replace(/[^A-Z0-9]+/gi, '-')}.pdf`);
      else downloadFile(await qrPngBlob(record.url), `${record.id}_${record.artworkCode.replace(/[^A-Z0-9]+/gi, '-')}_2048px.png`);
      notify(`${record.id} QR downloaded as ${format.toUpperCase()}`);
    } catch (error) {
      notify(error.message);
    }
  };

  applyLiteratureAppearance(localStorage.getItem(appearanceKey) || localStorage.getItem(legacyAppearanceKey) || 'validity');
  const openAppearanceDialog = () => {
    applyLiteratureAppearance(localStorage.getItem(appearanceKey) || localStorage.getItem(legacyAppearanceKey) || 'validity');
    byId('literatureAppearanceDialog').showModal();
  };
  byId('literatureAppearanceBtn').addEventListener('click', openAppearanceDialog);
  byId('globalAppearanceBtn').addEventListener('click', openAppearanceDialog);
  byId('literatureAppearanceOptions').addEventListener('click', event => {
    const button = event.target.closest('[data-literature-theme]');
    if (!button) return;
    const theme = applyLiteratureAppearance(button.dataset.literatureTheme);
    notify(`${button.querySelector('strong').textContent} appearance saved`);
    appendLiteratureGenerationAudit({action: 'Appearance Changed', theme});
  });
  byId('createLiteratureBtn').addEventListener('click', () => {
    resetCreateDialog();
    updateArtworkOptions();
    byId('createLiteratureDialog').showModal();
    setTimeout(() => byId('literatureArtworkInput').focus(), 0);
  });
  document.querySelectorAll('[data-literature-close]').forEach(button => button.addEventListener('click', () => closeDialog(button.dataset.literatureClose)));
  byId('literaturePdfInput').addEventListener('change', event => {byId('literaturePdfName').textContent = event.target.files[0]?.name || 'No file selected';setLiteratureFormMessage('literatureCreateMessage')});
  byId('replacementPdfInput').addEventListener('change', event => {byId('replacementPdfName').textContent = event.target.files[0]?.name || 'No file selected';setLiteratureFormMessage('literatureReplaceMessage')});
  byId('confirmCreateLiteratureBtn').addEventListener('click', async () => {
    const artworkCode = byId('literatureArtworkInput').value.trim(), itemName = byId('literatureItemInput').value.trim(), createdBy = byId('literatureCreatedBy').value.trim() || 'Administrator', file = byId('literaturePdfInput').files[0];
    if (!artworkCode || !itemName || !file) {
      const missing = [!artworkCode && 'Artwork Code', !itemName && 'Item Name', !file && 'PDF Literature File'].filter(Boolean).join(', ');
      setLiteratureFormMessage('literatureCreateMessage', `Required: ${missing}`, 'error');
      window.SurbhiAI?.warning(`Please complete: ${missing}.`);
      return;
    }
    refreshLiteratureFromStorage();
    const duplicate = literatureRecords.find(record => normalize(record.artworkCode) === normalize(artworkCode));
    if (duplicate) {
      appendLiteratureGenerationAudit({action: 'Duplicate Generation Blocked', artworkCode, existingQrId: duplicate.id, attemptedBy: createdBy});
      duplicateLiteratureId = duplicate.id;
      byId('duplicateLiteratureQrId').textContent = duplicate.id;
      byId('duplicateLiteratureArtwork').textContent = duplicate.artworkCode;
      window.SurbhiAI?.duplicate(`${artworkCode} already uses ${duplicate.id}. No duplicate QR was generated.`);
      closeDialog('create');
      byId('duplicateLiteratureDialog').showModal();
      return;
    }
    const button = byId('confirmCreateLiteratureBtn');
    await runLiteratureAction(button, 'literatureCreateMessage', 'Generating permanent QR…', async () => {
      let lockToken = '';
      try {
        await validatePdf(file);
        lockToken = acquireLiteratureGenerationLock();
        refreshLiteratureFromStorage();
        const lockedDuplicate = literatureRecords.find(record => normalize(record.artworkCode) === normalize(artworkCode));
        if (lockedDuplicate) {
          appendLiteratureGenerationAudit({action: 'Duplicate Generation Blocked', artworkCode, existingQrId: lockedDuplicate.id, attemptedBy: createdBy});
          throw new Error(`A Literature QR already exists for ${artworkCode}: ${lockedDuplicate.id}`);
        }
        const {id, counter} = nextLiteratureId(), timestamp = new Date().toISOString(), url = `${permanentBaseUrl}/${id}`, key = `${id}:V1`;
        qrMatrix(url);
        await putLiteraturePdf(key, file);
        const record = {
          id, artworkCode, artworkKey: normalize(artworkCode), itemName, version: 1, url, createdAt: timestamp, createdBy,
          updatedAt: timestamp, updatedBy: createdBy, status: 'Active',
          currentFile: {name: file.name, size: file.size, key},
          history: [{version: 'V1', timestamp, artworkCode, itemName, fileName: file.name, action: 'QR Created', previousVersion: '—', newVersion: 'V1', updatedBy: createdBy}]
        };
        literatureRecords.unshift(record);
        localStorage.setItem(counterKey, String(counter));
        persistLiterature();
        appendLiteratureGenerationAudit({action: 'Permanent QR Created', artworkCode, qrId: id, createdBy});
        selectedLiteratureId = id;
        closeDialog('create');
        renderLiterature();
        notify(`${id} saved permanently in this browser · Duplicate lock active`);
      } finally {
        if (lockToken) releaseLiteratureGenerationLock(lockToken);
      }
    });
  });
  byId('confirmReplaceLiteratureBtn').addEventListener('click', async () => {
    let record = recordById(replacementLiteratureId);
    const file = byId('replacementPdfInput').files[0], updatedBy = byId('literatureUpdatedBy').value.trim() || 'Administrator';
    if (!record || !file) {
      setLiteratureFormMessage('literatureReplaceMessage', 'Choose the revised PDF literature file', 'error');
      window.SurbhiAI?.warning('Please choose the revised PDF literature file first.');
      return;
    }
    const button = byId('confirmReplaceLiteratureBtn');
    await runLiteratureAction(button, 'literatureReplaceMessage', 'Replacing PDF · Keeping same QR…', async () => {
      let lockToken = '';
      try {
        await validatePdf(file);
        lockToken = acquireLiteratureGenerationLock();
        refreshLiteratureFromStorage();
        record = recordById(replacementLiteratureId);
        if (!record) throw new Error('The saved Literature QR record is no longer available');
        const previousVersion = record.version, nextVersion = previousVersion + 1, timestamp = new Date().toISOString(), key = `${record.id}:V${nextVersion}`;
        await putLiteraturePdf(key, file);
        record.version = nextVersion;
        record.currentFile = {name: file.name, size: file.size, key};
        record.updatedAt = timestamp;
        record.updatedBy = updatedBy;
        record.status = 'Literature Updated';
        record.history.push({version: `V${nextVersion}`, timestamp, artworkCode: record.artworkCode, itemName: record.itemName, fileName: file.name, action: 'PDF Replaced · Same QR Retained', previousVersion: `V${previousVersion}`, newVersion: `V${nextVersion}`, updatedBy});
        persistLiterature();
        appendLiteratureGenerationAudit({action: 'Literature PDF Replaced', artworkCode: record.artworkCode, qrId: record.id, previousVersion: `V${previousVersion}`, newVersion: `V${nextVersion}`, updatedBy});
        selectedLiteratureId = record.id;
        closeDialog('replace');
        renderLiterature();
        notify(`${record.id} updated to V${nextVersion} · QR unchanged`);
      } finally {
        if (lockToken) releaseLiteratureGenerationLock(lockToken);
      }
    });
  });
  byId('literatureTableBody').addEventListener('click', event => {
    const button = event.target.closest('[data-literature-action]');
    if (!button) return;
    const {id, literatureAction: action} = button.dataset;
    if (action === 'view') selectLiterature(id);
    if (action === 'download') {
      selectLiterature(id);
      downloadLiteratureQr(id, 'png');
    }
    if (action === 'replace') openReplaceDialog(id);
    if (action === 'history') openHistoryDialog(id);
  });
  byId('literatureTableBody').addEventListener('change', event => {
    const select = event.target.closest('[data-literature-status]');
    if (!select) return;
    refreshLiteratureFromStorage();
    const record = recordById(select.dataset.literatureStatus);
    if (!record || record.status === select.value) return;
    const previous = record.status, timestamp = new Date().toISOString(), updatedBy = 'Administrator';
    record.status = select.value;
    record.updatedAt = timestamp;
    record.updatedBy = updatedBy;
    record.history.push({version: `V${record.version}`, timestamp, artworkCode: record.artworkCode, itemName: record.itemName, fileName: record.currentFile.name, action: `Status Changed: ${previous} → ${record.status}`, previousVersion: `V${record.version}`, newVersion: `V${record.version}`, updatedBy});
    persistLiterature();
    appendLiteratureGenerationAudit({action: 'Literature Status Changed', artworkCode: record.artworkCode, qrId: record.id, previousStatus: previous, newStatus: record.status, updatedBy});
    renderLiterature();
    notify(`${record.id} status updated · Record retained`);
  });
  ['literatureArtworkSearch', 'literatureItemSearch', 'literatureQrSearch'].forEach(id => byId(id).addEventListener('input', renderLiteratureTable));
  byId('viewLiteratureBtn').addEventListener('click', () => viewCurrentLiterature(selectedLiteratureId));
  byId('replaceLiteratureBtn').addEventListener('click', () => openReplaceDialog(selectedLiteratureId));
  byId('literatureHistoryBtn').addEventListener('click', () => openHistoryDialog(selectedLiteratureId));
  byId('copyLiteratureUrl').addEventListener('click', async () => {
    const record = recordById(selectedLiteratureId);
    if (!record) return;
    await navigator.clipboard.writeText(record.url);
    notify('Permanent Literature URL copied');
  });
  document.querySelectorAll('[data-qr-download]').forEach(button => button.addEventListener('click', () => downloadLiteratureQr(selectedLiteratureId, button.dataset.qrDownload)));
  byId('viewExistingLiteratureBtn').addEventListener('click', () => {
    closeDialog('duplicate');
    selectLiterature(duplicateLiteratureId);
    navigate('digital-insert');
  });
  byId('replaceExistingLiteratureBtn').addEventListener('click', () => {
    const id = duplicateLiteratureId;
    closeDialog('duplicate');
    openReplaceDialog(id);
  });
  window.addEventListener('storage', event => {
    if (event.key === storageKey) {
      refreshLiteratureFromStorage();
      if (selectedLiteratureId && !recordById(selectedLiteratureId)) selectedLiteratureId = '';
      renderLiterature();
    }
    if ([appearanceKey, legacyAppearanceKey].includes(event.key) && event.newValue) applyLiteratureAppearance(event.newValue);
  });

  renderLiterature();
})();
