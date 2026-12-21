const COLORS = ['#fff475', '#fbbc04', '#ccff90', '#cbf0f8', '#fdcfe8'];
const THEMES = [
  { id: 'light', label: 'โหมด: สว่าง' },
  { id: 'dark', label: 'โหมด: มืด' },
  { id: 'cork', label: 'โหมด: ไม้ก๊อก' }
];

const noteInput = document.getElementById('noteInput');
const colorSelect = document.getElementById('colorSelect');
const addBtn = document.getElementById('addBtn');
const board = document.getElementById('board');
const searchInput = document.getElementById('searchInput');
const colorFilters = document.getElementById('colorFilters');
const clearAllBtn = document.getElementById('clearAllBtn');
const themeBtn = document.getElementById('themeBtn');

let notes = JSON.parse(localStorage.getItem('myPostIts')) || [];
let currentTheme = localStorage.getItem('postItTheme') || 'light';
let activeColorFilter = 'all';
let draggedIndex = null;

function formatNow() {
  return new Date().toLocaleString('th-TH', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function randomTilt() {
  const angles = [-2.5, -1.8, -1.2, 1.2, 1.8, 2.5];
  return angles[Math.floor(Math.random() * angles.length)];
}

function saveNotes() {
  localStorage.setItem('myPostIts', JSON.stringify(notes));
}

function applyTheme(themeId) {
  currentTheme = themeId;
  document.body.setAttribute('data-theme', themeId);
  localStorage.setItem('postItTheme', themeId);
  const found = THEMES.find(t => t.id === themeId) || THEMES[0];
  themeBtn.textContent = found.label;
}

function renderNotes() {
  const keyword = searchInput.value.trim().toLowerCase();
  board.innerHTML = '';

  notes.forEach((note, index) => {
    if (!note.tilt) note.tilt = randomTilt();
    if (!note.createdAt) note.createdAt = formatNow();

    const matchesColor = activeColorFilter === 'all' || note.color === activeColorFilter;
    const matchesText = !keyword || note.text.toLowerCase().includes(keyword);
    if (!matchesColor || !matchesText) return;

    const noteEl = document.createElement('div');
    noteEl.className = 'note';
    noteEl.style.backgroundColor = note.color;
    noteEl.style.setProperty('--tilt', `${note.tilt}deg`);
    noteEl.draggable = true;

    // ลากสลับตำแหน่ง (Drag & Drop)
    noteEl.addEventListener('dragstart', () => {
      draggedIndex = index;
      noteEl.classList.add('dragging');
    });

    noteEl.addEventListener('dragend', () => {
      draggedIndex = null;
      noteEl.classList.remove('dragging');
      document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
    });

    noteEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (draggedIndex !== null && draggedIndex !== index) {
        noteEl.classList.add('drag-over');
      }
    });

    noteEl.addEventListener('dragleave', () => {
      noteEl.classList.remove('drag-over');
    });

    noteEl.addEventListener('drop', (e) => {
      e.preventDefault();
      noteEl.classList.remove('drag-over');
      if (draggedIndex === null || draggedIndex === index) return;

      const [moved] = notes.splice(draggedIndex, 1);
      notes.splice(index, 0, moved);
      saveNotes();
      renderNotes();
    });

    // แถบบน: จุดเปลี่ยนสี + ปุ่มลบ
    const topBar = document.createElement('div');
    topBar.className = 'note-top';

    const dotsWrap = document.createElement('div');
    dotsWrap.className = 'color-dots';
    COLORS.forEach(hex => {
      const dotBtn = document.createElement('button');
      dotBtn.type = 'button';
      dotBtn.className = 'color-dot-btn' + (note.color === hex ? ' selected' : '');
      dotBtn.style.backgroundColor = hex;
      dotBtn.title = 'เปลี่ยนสีโน้ต';
      dotBtn.onclick = (e) => {
        e.stopPropagation();
        notes[index].color = hex;
        saveNotes();
        renderNotes();
      };
      dotsWrap.appendChild(dotBtn);
    });

    const moveWrap = document.createElement('div');
    moveWrap.className = 'move-btns';

    const leftBtn = document.createElement('button');
    leftBtn.type = 'button';
    leftBtn.className = 'move-btn';
    leftBtn.textContent = '←';
    leftBtn.title = 'เลื่อนไปด้านหน้า';
    leftBtn.disabled = index === 0;
    leftBtn.onclick = (e) => {
      e.stopPropagation();
      if (index === 0) return;
      [notes[index - 1], notes[index]] = [notes[index], notes[index - 1]];
      saveNotes();
      renderNotes();
    };

    const rightBtn = document.createElement('button');
    rightBtn.type = 'button';
    rightBtn.className = 'move-btn';
    rightBtn.textContent = '→';
    rightBtn.title = 'เลื่อนไปด้านหลัง';
    rightBtn.disabled = index === notes.length - 1;
    rightBtn.onclick = (e) => {
      e.stopPropagation();
      if (index === notes.length - 1) return;
      [notes[index], notes[index + 1]] = [notes[index + 1], notes[index]];
      saveNotes();
      renderNotes();
    };

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'delete-btn';
    delBtn.textContent = '✖';
    delBtn.title = 'ลบโน้ต';
    delBtn.onclick = () => {
      notes.splice(index, 1);
      saveNotes();
      renderNotes();
    };

    moveWrap.append(leftBtn, rightBtn, delBtn);
    topBar.append(dotsWrap, moveWrap);

    // เนื้อหาโน้ต (ดับเบิลคลิกเพื่อแก้)
    const textEl = document.createElement('div');
    textEl.className = 'note-text';
    textEl.textContent = note.text;

    textEl.addEventListener('dblclick', () => {
      const textarea = document.createElement('textarea');
      textarea.className = 'note-edit-area';
      textarea.value = notes[index].text;
      noteEl.draggable = false;

      const finishEdit = () => {
        const updated = textarea.value.trim();
        if (updated) {
          notes[index].text = updated;
          notes[index].createdAt = `${formatNow()} (แก้แล้ว)`;
          saveNotes();
        }
        renderNotes();
      };

      textarea.addEventListener('blur', finishEdit);
      textarea.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          finishEdit();
        }
        if (e.key === 'Escape') {
          renderNotes();
        }
      });

      textEl.replaceWith(textarea);
      textarea.focus();
    });

    // วันที่และเวลาด้านล่าง
    const dateEl = document.createElement('div');
    dateEl.className = 'note-date';
    dateEl.textContent = note.createdAt;

    noteEl.append(topBar, textEl, dateEl);
    board.appendChild(noteEl);
  });
}

function addNote() {
  const text = noteInput.value.trim();
  if (!text) return;

  notes.unshift({
    text,
    color: colorSelect.value,
    createdAt: formatNow(),
    tilt: randomTilt()
  });

  noteInput.value = '';
  saveNotes();
  renderNotes();
}

addBtn.addEventListener('click', addNote);
noteInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addNote();
});

searchInput.addEventListener('input', renderNotes);

colorFilters.addEventListener('click', (e) => {
  const btn = e.target.closest('.filter-btn');
  if (!btn) return;
  activeColorFilter = btn.dataset.color;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderNotes();
});

clearAllBtn.addEventListener('click', () => {
  if (!notes.length) return;
  if (confirm('ต้องการลบโน้ตทั้งหมดบนกระดานใช่ไหม?')) {
    notes = [];
    saveNotes();
    renderNotes();
  }
});

themeBtn.addEventListener('click', () => {
  const idx = THEMES.findIndex(t => t.id === currentTheme);
  const next = THEMES[(idx + 1) % THEMES.length];
  applyTheme(next.id);
});

applyTheme(currentTheme);
saveNotes();
renderNotes();