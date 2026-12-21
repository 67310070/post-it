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

    // ลากสลับตำแหน่งด้วยนิ้วและเมาส์ (Pointer Events)
    noteEl.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target.closest('button, textarea, input')) return;

      const startX = e.clientX;
      const startY = e.clientY;
      const rect = noteEl.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;
      const offsetY = e.clientY - rect.top;

      let isDragging = false;
      let ghost = null;
      let targetIndex = index;

      const onPointerMove = (moveEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;

        if (!isDragging && Math.hypot(dx, dy) < 8) return;

        if (!isDragging) {
          isDragging = true;
          noteEl.classList.add('placeholder-card');

          ghost = noteEl.cloneNode(true);
          ghost.classList.remove('placeholder-card');
          ghost.classList.add('touch-dragging');
          ghost.style.width = `${rect.width}px`;
          ghost.style.height = `${rect.height}px`;
          document.body.appendChild(ghost);
        }

        ghost.style.left = `${moveEvent.clientX - offsetX}px`;
        ghost.style.top = `${moveEvent.clientY - offsetY}px`;

        const cards = [...board.querySelectorAll('.note')];
        cards.forEach(c => c.classList.remove('drag-over'));

        const overCard = cards.find((card, idx) => {
          if (idx === index) return false;
          const r = card.getBoundingClientRect();
          return (
            moveEvent.clientX >= r.left &&
            moveEvent.clientX <= r.right &&
            moveEvent.clientY >= r.top &&
            moveEvent.clientY <= r.bottom
          );
        });

        if (overCard) {
          overCard.classList.add('drag-over');
          targetIndex = [...board.querySelectorAll('.note')].indexOf(overCard);
        } else {
          targetIndex = index;
        }
      };

      const cleanup = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        board.querySelectorAll('.drag-over').forEach(c => c.classList.remove('drag-over'));
        if (ghost) ghost.remove();
        noteEl.classList.remove('placeholder-card');
      };

      const onPointerUp = () => {
        const didDrag = isDragging;
        cleanup();
        if (!didDrag) return;
        if (targetIndex !== index && targetIndex >= 0 && targetIndex < notes.length) {
          const [moved] = notes.splice(index, 1);
          notes.splice(targetIndex, 0, moved);
          saveNotes();
          renderNotes();
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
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