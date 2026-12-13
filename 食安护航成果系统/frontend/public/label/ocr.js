/* A local draft helper. Only the existing workshop confirmation flow can publish a card. */
window.createWorkshopOcr = function (getRevision) {
  const byId = id => document.getElementById(id);
  const panel = byId('wsOcrPanel');
  const button = byId('btnOcr');
  const status = byId('ocrStatus');
  const source = byId('ocrSource');
  const fields = new Map(Object.entries({
    foodName: 'wsFoodName', netWeight: 'wsNetWeight', pieceWeight: 'wsPieceWeight',
    scCode: 'wsScCode', standardCode: 'wsStdCode', shelfLife: 'wsShelfLife',
    storage: 'wsStorage', ingredients: 'wsIngredients', sugarG: 'nSugar'
  }));
  for (const [key, id] of Object.entries({
    energyKj: 'nEnergy', proteinG: 'nProtein', fatG: 'nFat', carbG: 'nCarb', sodiumMg: 'nSodium',
    saturatedFatG: 'nSaturated'
  })) {
    fields.set(key, id);
    fields.set(key.replace(/(Kj|Mg|G)$/, 'Nrv'), id + 'Label');
  }
  let file, controller;
  let used = false;
  const reset = () => {
    controller?.abort();
    controller = null;
    file = null;
    used = false;
    button.disabled = false;
    status.textContent = '';
    panel.classList.add('hidden');
    source.classList.add('hidden');
    source.open = false;
    byId('reportPhoto').checked = false;
    byId('ocrRows').replaceChildren();
    for (const id of fields.values()) byId(id).classList.remove('ocr-review');
  };
  function attach(photo) {
    file = photo;
    panel.classList.remove('hidden');
    const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
    const valid = ['image/jpeg', 'image/png'].includes(file.type) && file.size <= 5 * 1024 ** 2;
    button.disabled = !local || !valid;
    status.textContent = !local ? '请通过本机演示服务使用 OCR。当前可手动填写。'
      : !valid ? '识别支持 5 MiB 以内的 PNG 或 JPEG。也可手动填写。'
      : '点击后仅将照片交给本机服务处理，不上传云端。识别结果需要人工核对。';
  }
  function showEvidence(rows) {
    const box = byId('ocrBox'), image = byId('wsPhoto');
    box.hidden = true;
    source.classList.toggle('hidden', !rows.length);
    source.ontoggle = () => { box.hidden = true; };
    byId('ocrRows').replaceChildren(...rows.map(row => {
      const link = document.createElement('button');
      link.type = 'button';
      link.textContent = (row.uncertain ? '请核对：' : '') + row.text;
      link.onclick = () => {
        if (!image.naturalWidth || !image.naturalHeight) return;
        const x = 100 / image.naturalWidth, y = 100 / image.naturalHeight;
        Object.assign(box.style, {
          left: row.left * x + '%', top: row.top * y + '%',
          width: (row.right - row.left) * x + '%', height: (row.bottom - row.top) * y + '%'
        });
        box.hidden = false;
        image.scrollIntoView({block: 'nearest'});
      };
      return link;
    }));
  }
  button.onclick = async () => {
    if (!file || button.disabled) return;
    const revision = getRevision();
    const request = new AbortController();
    controller = request;
    button.disabled = true;
    status.textContent = '正在本机识别照片…';
    const timer = setTimeout(() => request.abort(), 40000);
    try {
      const response = await fetch('/api/label/ocr/prefill', {
        method: 'POST', headers: {'Content-Type': file.type}, body: file,
        signal: request.signal, redirect: 'error', credentials: 'omit'
      });
      const result = await response.json();
      if (controller !== request) return;
      if (revision !== getRevision() || byId('chkHumanConfirm').checked) {
        status.textContent = '表单已修改或已确认，未应用本次结果。';
        return;
      }
      if (!response.ok || result.code !== 200) {
        status.textContent = result.message || '识别暂不可用，可继续手动填写。';
        return;
      }
      const {suggestions, rows, warnings} = result.data;
      showEvidence(rows);
      const changed = [];
      for (const suggestion of suggestions) {
        const id = fields.get(suggestion.key);
        if (['nSugar', 'nSaturated', 'nSaturatedLabel'].includes(id) && !byId('chkPlan2025').checked) continue;
        const input = id && byId(id);
        if (!input || input.value.trim() || input.validity.badInput) continue;
        input.value = suggestion.value;
        if (!input.value) continue;
        changed.push(input);
        input.classList.toggle('ocr-review', suggestion.uncertain);
      }
      if (changed.length) {
        used = true;
        // 一次预填可能同时更新食品名称及配料，先撤销旧照片版面复核。
        byId('chkLayout').checked = false;
        // Use the same dirty flag, race protection, and rule checks as a manual edit.
        changed[0].dispatchEvent(new Event('input', {bubbles: true}));
      }
      status.textContent = ['已预填 ' + changed.length + ' 个空白项。请逐项核对，尤其是浅黄色字段和配料续行。', ...warnings].join('\n');
    } catch {
      if (controller === request) status.textContent = '未能完成本机识别。请重新尝试或手动填写。';
    } finally {
      clearTimeout(timer);
      if (controller === request) {
        controller = null;
        button.disabled = false;
      }
    }
  };
  function thumbnail() {
    const image = byId('wsPhoto');
    if (!byId('reportPhoto').checked || !image?.naturalWidth) return '';
    const ratio = Math.min(1, 960 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.83);
  }
  return {attach, reset, thumbnail, used: () => used};
};
