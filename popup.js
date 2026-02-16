let items = JSON.parse(localStorage.getItem('items') || JSON.stringify([
  { id: 1704403200000, name: "Terminal Green", hex: "#3fb950", date: "2024-01-05", url: "https://github.com", favorite: true },
  { id: 1704490000000, name: "Ocean Deep", hex: "#0077be", date: "2024-01-06", url: "https://colorhunt.co", favorite: false },
  { id: 1704576000000, name: "Coral Reef", hex: "#ff7f50", date: "2024-01-07", url: "https://dribbble.com", favorite: false },
  { id: 1704662400000, name: "Midnight Navy", hex: "#191970", date: "2024-01-08", url: "https://developer.mozilla.org", favorite: true },
  { id: 1704748800000, name: "Golden Amber", hex: "#ffaa00", date: "2024-01-09", url: "https://figma.com", favorite: false },
  { id: 1704835200000, name: "Slate Gray", hex: "#6e7781", date: "2024-01-10", url: "https://stackoverflow.com", favorite: false }
]));

document.addEventListener('DOMContentLoaded', () => {
  renderItems();
  
  document.getElementById('eyedropper-btn').addEventListener('click', handleEyedropperClick);
  document.getElementById('settings-btn').addEventListener('click', handleSettingsClick);
  document.getElementById('export-css').addEventListener('click', handleExportCSS);
  document.getElementById('export-scss').addEventListener('click', handleExportSCSS);
  document.getElementById('export-json').addEventListener('click', handleExportJSON);
  document.getElementById('export-ase').addEventListener('click', handleExportASE);
  
  document.getElementById('add-form').addEventListener('submit', handleFormSubmit);
  
  const fileInput = document.getElementById('file-input');
  const dropZone = document.getElementById('drop-zone');
  
  fileInput.addEventListener('change', handleFileChange);
  
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-active');
  });
  
  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-active');
  });
  
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-active');
    if (e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  });
});

function renderItems() {
  const container = document.getElementById('item-list');
  const emptyState = document.getElementById('empty-state');
  
  container.innerHTML = '';
  
  if (items.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  items.forEach(item => {
    const el = document.createElement('div');
    el.className = 'item-card';
    el.style.animationDelay = `${items.indexOf(item) * 50}ms`;
    el.innerHTML = `
      <div class="color-swatch" style="background-color: ${item.hex}"></div>
      <div class="item-details">
        <h4>${item.name}</h4>
        <span>${item.hex} • ${item.date}</span>
      </div>
      <button class="btn-toggle" data-id="${item.id}" title="Toggle favorite">${item.favorite ? '★' : '☆'}</button>
      <button class="btn-delete" data-id="${item.id}">Delete</button>
    `;
    container.appendChild(el);
  });
  
  document.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', (e) => deleteItem(parseInt(e.target.dataset.id)));
  });
  
  document.querySelectorAll('.btn-toggle').forEach(btn => {
    btn.addEventListener('click', (e) => toggleItem(parseInt(e.target.dataset.id)));
  });
}

function addItem(item) {
  items.unshift(item);
  localStorage.setItem('items', JSON.stringify(items));
  renderItems();
  showToast('Saved!');
}

function deleteItem(id) {
  items = items.filter(i => i.id !== id);
  localStorage.setItem('items', JSON.stringify(items));
  renderItems();
  showToast('Deleted!');
}

function toggleItem(id) {
  const item = items.find(i => i.id === id);
  if (item) {
    item.favorite = !item.favorite;
    localStorage.setItem('items', JSON.stringify(items));
    renderItems();
    showToast(item.favorite ? 'Added to favorites' : 'Removed from favorites');
  }
}

function handleFormSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('item-name').value;
  const hex = document.getElementById('item-hex').value;
  
  if (name && hex) {
    addItem({
      id: Date.now(),
      name: name,
      hex: hex,
      date: new Date().toLocaleDateString('en-CA'),
      url: 'manual-entry',
      favorite: false
    });
    e.target.reset();
  }
}

function handleFileChange(e) {
  const file = e.target.files[0];
  if (file) processFile(file);
}

function processFile(file) {
  if (file.size > 5 * 1024 * 1024) {
    showToast('Error: File too large (max 5MB)');
    return;
  }
  
  showToast('Loading file...');
  const reader = new FileReader();
  
  reader.onload = (evt) => {
    try {
      const text = evt.target.result;
      
      if (file.name.endsWith('.json')) {
        const data = JSON.parse(text);
        if (Array.isArray(data)) {
          data.forEach(item => {
            if (item.hex && item.name) {
              addItem({
                id: Date.now() + Math.random(),
                name: item.name,
                hex: item.hex,
                date: item.date || new Date().toLocaleDateString('en-CA'),
                url: item.url || file.name,
                favorite: item.favorite || false
              });
            }
          });
          showToast(`Imported ${data.length} colors`);
        }
      } else if (file.name.endsWith('.css') || file.name.endsWith('.scss')) {
        const hexMatches = text.match(/#[0-9A-Fa-f]{6}/g) || [];
        const uniqueColors = [...new Set(hexMatches)];
        uniqueColors.forEach((hex, idx) => {
          addItem({
            id: Date.now() + idx,
            name: `Imported ${idx + 1}`,
            hex: hex,
            date: new Date().toLocaleDateString('en-CA'),
            url: file.name,
            favorite: false
          });
        });
        showToast(`Imported ${uniqueColors.length} colors from CSS`);
      } else {
        showToast('File processed');
      }
    } catch (err) {
      showToast('Error: Invalid file format');
    }
  };
  
  reader.onerror = () => {
    showToast('Error reading file');
  };
  
  reader.readAsText(file);
}

function handleEyedropperClick() {
  showToast('Click anywhere to pick color...');
  chrome.runtime.sendMessage({action: 'pickColor'}, (response) => {
    if (chrome.runtime.lastError) {
      showToast('Error: ' + chrome.runtime.lastError.message);
      return;
    }
    if (response && response.color) {
      addItem({
        id: Date.now(),
        name: `Color ${response.color}`,
        hex: response.color,
        date: new Date().toLocaleDateString('en-CA'),
        url: response.url || 'current-tab',
        favorite: false
      });
      showToast('Color picked: ' + response.color);
    } else if (response && response.error) {
      showToast('Error: ' + response.error);
    }
  });
}

function handleExportCSS() {
  let css = ':root {\n';
  items.forEach(item => {
    const varName = item.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
    css += `  --color-${varName}: ${item.hex};\n`;
  });
  css += '}';
  
  const blob = new Blob([css], {type: 'text/css'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'colors.css';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Exported CSS');
}

function handleExportSCSS() {
  let scss = '// Generated Color Palette\n';
  items.forEach(item => {
    const varName = item.name.toLowerCase().replace(/[^a-z0-9]/g, '-');
    scss += `$color-${varName}: ${item.hex};\n`;
  });
  
  const blob = new Blob([scss], {type: 'text/x-scss'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'colors.scss';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Exported SCSS');
}

function handleExportJSON() {
  const blob = new Blob([JSON.stringify(items, null, 2)], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'palette.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Exported JSON');
}

function handleExportASE() {
  let aseContent = 'ASEF v1.0\n';
  aseContent += `Colors: ${items.length}\n`;
  items.forEach(item => {
    aseContent += `${item.name}\t${item.hex}\n`;
  });
  
  const blob = new Blob([aseContent], {type: 'application/octet-stream'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'palette.ase';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('Exported ASE');
}

function handleSettingsClick() {
  showToast('Settings: v1.0.0');
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}