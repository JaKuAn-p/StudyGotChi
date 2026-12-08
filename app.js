const dayNames = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const monthNames = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const shortDays = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const colors = { reading: 'event-reading', review: 'event-review', exam: 'event-exam' };
const today = new Date();
let weekStart = new Date(today);
weekStart = new Date(today.getFullYear(), today.getMonth(), 1);
let selectedDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
let events = JSON.parse(localStorage.getItem('studygotchi-events-v2')) || [];
let editingId = null;
const plannerToday = new Date(today);
let reminderEvent = null;
let timerInterval = null;
let timerRemaining = 0;
let timerCompleted = false;
let pet = JSON.parse(localStorage.getItem('studygotchi-pet')) || { alive: true, sessions: 0, level: 1 };
const outfits = [
  { id: 'flower-crown', name: 'มงกุฎดอกไม้', price: 20 },
  { id: 'star-hat', name: 'หมวกดาว', price: 30 },
  { id: 'blue-scarf', name: 'ผ้าพันคอฟ้า', price: 40 }
];
pet.coins = Number(pet.coins) || 0;
pet.ownedOutfits = Array.isArray(pet.ownedOutfits)
  ? pet.ownedOutfits.filter((id) => outfits.some((outfit) => outfit.id === id))
  : [];
pet.equippedOutfit = pet.ownedOutfits.includes(pet.equippedOutfit) ? pet.equippedOutfit : null;
let currentUsername = 'คุณ';
let wardrobeMessage = '';
const demoPlayers = [
  { name: 'Mild', sessions: 12 },
  { name: 'Beam', sessions: 8 },
  { name: 'Ploy', sessions: 5 }
];

const $ = (selector) => document.querySelector(selector);
const formatDateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const timeToMinutes = (time) => { const [hours, minutes] = time.split(':').map(Number); return hours * 60 + minutes; };
const formatTime = (time) => time.replace(':00', '.00').replace(':30', '.30');
const saveEvents = () => localStorage.setItem('studygotchi-events-v2', JSON.stringify(events));
const savePet = () => localStorage.setItem('studygotchi-pet', JSON.stringify(pet));
function getTimePickerValue(name) { return $(`#plannerForm input[name="${name}"]`).value.trim(); }
function isValidTime(time) { return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time); }

$('#loginForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const usernameInput = $('#loginForm input[name="username"]');
  const passwordInput = $('#loginForm input[name="password"]');
  const username = usernameInput.value.trim();
  const password = passwordInput.value.trim();
  if (!username || !password) {
    $('#loginError').hidden = false;
    return;
  }
  $('#loginError').hidden = true;
  $('#signedInUser').textContent = username;
  $('#userAvatar').textContent = username.charAt(0).toUpperCase();
  currentUsername = username;
  renderLeaderboard();
  $('#loginBackdrop').classList.add('is-hidden');
});
$('#userAvatar').addEventListener('click', () => {
  $('#loginForm').reset();
  $('#loginBackdrop').hidden = false;
  $('#loginBackdrop').classList.remove('is-hidden');
  $('#loginForm input[name="username"]').focus();
});

function renderPet() {
  $('#petLevel').textContent = `LV. ${pet.level}`;
  $('#petSessions').textContent = `${pet.sessions} วัน`;
  $('#petHearts').textContent = pet.alive ? '♥♥♥' : '♡♡♡';
  $('#petStatus').textContent = pet.alive ? (pet.sessions ? 'แข็งแรงขึ้นจากการอ่าน' : 'พร้อมโตไปกับคุณ') : 'หมดแรงเพราะหยุดอ่านก่อนเวลา';
  $('#pixelPet').classList.toggle('dead', !pet.alive);
  $('#petZ').hidden = pet.alive;
  $('#revivePet').hidden = pet.alive;
  $('#petCoins').textContent = pet.coins;
  const equippedOutfit = outfits.find((outfit) => outfit.id === pet.equippedOutfit);
  $('#pixelPet').classList.toggle('has-outfit', Boolean(equippedOutfit));
  $('#petAccessory').dataset.outfit = equippedOutfit?.id || '';
  renderLeaderboard();
}

function renderWardrobe() {
  $('#wardrobeCoins').textContent = pet.coins;
  $('#wardrobeMessage').textContent = wardrobeMessage;
  const list = $('#wardrobeList');
  list.replaceChildren();

  const addOutfitRow = (outfit, isRemoval = false) => {
    const row = document.createElement('li');
    row.className = 'wardrobe-item';
    const icon = document.createElement('span');
    icon.className = `outfit-sprite outfit-sprite--${isRemoval ? 'none' : outfit.id}`;
    icon.setAttribute('aria-hidden', 'true');
    const info = document.createElement('div');
    info.className = 'wardrobe-item-info';
    const name = document.createElement('strong');
    name.textContent = isRemoval ? 'ไม่ใส่ชุด' : outfit.name;
    const detail = document.createElement('small');
    const owned = !isRemoval && pet.ownedOutfits.includes(outfit.id);
    const equipped = isRemoval
      ? !pet.equippedOutfit
      : pet.equippedOutfit === outfit.id;
    detail.textContent = isRemoval ? 'กลับไปใช้ลุคเดิม' : owned ? 'มีไอเทมนี้แล้ว' : `${outfit.price} coins`;
    info.append(name, detail);

    const button = document.createElement('button');
    button.className = 'outfit-action-button';
    button.type = 'button';
    button.textContent = isRemoval
      ? (equipped ? 'เลือกแล้ว' : 'ถอดชุด')
      : equipped
        ? 'ใส่อยู่'
        : owned
          ? 'ใส่'
          : pet.coins >= outfit.price
            ? 'ซื้อ'
            : `ขาด ${outfit.price - pet.coins}`;
    button.disabled = equipped || (!isRemoval && !owned && pet.coins < outfit.price);
    button.addEventListener('click', () => selectOutfit(isRemoval ? null : outfit.id));

    row.append(icon, info, button);
    list.appendChild(row);
  };

  addOutfitRow(null, true);
  outfits.forEach((outfit) => addOutfitRow(outfit));
}

function selectOutfit(outfitId) {
  if (!outfitId) {
    pet.equippedOutfit = null;
    wardrobeMessage = 'ถอดชุดแล้ว';
  } else {
    const outfit = outfits.find((item) => item.id === outfitId);
    if (!outfit) return;
    if (!pet.ownedOutfits.includes(outfitId)) {
      if (pet.coins < outfit.price) return;
      pet.coins -= outfit.price;
      pet.ownedOutfits.push(outfitId);
      wardrobeMessage = `ซื้อ${outfit.name}แล้ว`;
    } else {
      wardrobeMessage = `ใส่${outfit.name}แล้ว`;
    }
    pet.equippedOutfit = outfitId;
  }
  savePet();
  renderPet();
  renderWardrobe();
}

function renderLeaderboard() {
  const players = [
    ...demoPlayers.map((player) => ({ ...player, isCurrent: false })),
    { name: currentUsername, sessions: Number(pet.sessions) || 0, isCurrent: true }
  ].sort((a, b) => b.sessions - a.sessions || Number(b.isCurrent) - Number(a.isCurrent) || a.name.localeCompare(b.name));
  const medals = ['🥇', '🥈', '🥉'];
  const list = $('#leaderboardList');
  if (!list) return;
  list.replaceChildren();
  players.forEach((player, index) => {
    const row = document.createElement('li');
    row.className = `leaderboard-row${player.isCurrent ? ' is-current' : ''}`;
    const rank = document.createElement('span');
    rank.className = 'leaderboard-rank';
    rank.textContent = medals[index] || `${index + 1}`;
    const name = document.createElement('span');
    name.className = 'leaderboard-name';
    name.textContent = player.name;
    if (player.isCurrent) {
      const you = document.createElement('small');
      you.textContent = 'คุณ';
      name.append(' ', you);
    }
    const score = document.createElement('strong');
    score.className = 'leaderboard-sessions';
    score.textContent = `${player.sessions} เซสชัน`;
    row.append(rank, name, score);
    list.appendChild(row);
  });
  $('#leaderboardScore').textContent = `${Number(pet.sessions) || 0} เซสชัน`;
}

function completePetSession() {
  if (timerCompleted || !reminderEvent) return;
  timerCompleted = true;
  pet.alive = true;
  pet.sessions += 1;
  pet.level = Math.floor(pet.sessions / 3) + 1;
  pet.coins += 10;
  savePet();
  renderPet();
}

function killPet() {
  if (timerCompleted || !reminderEvent) return;
  pet.alive = false;
  savePet();
  renderPet();
}

function renderMiniCalendar() {
  const first = new Date(weekStart.getFullYear(), weekStart.getMonth(), 1);
  const totalDays = new Date(weekStart.getFullYear(), weekStart.getMonth() + 1, 0).getDate();
  let html = `<div class="mini-head"><strong>${monthNames[weekStart.getMonth()]} ${weekStart.getFullYear() + 543}</strong><span class="mini-nav"><button class="mini-nav-button" id="miniPrev" aria-label="เดือนก่อน">‹</button><button class="mini-nav-button" id="miniNext" aria-label="เดือนถัดไป">›</button></span></div><div class="mini-week">${shortDays.map((day) => `<span>${day}</span>`).join('')}</div><div class="mini-dates">`;
  for (let i = 0; i < first.getDay(); i += 1) html += '<span class="muted">·</span>';
  for (let day = 1; day <= totalDays; day += 1) {
    const selected = day === selectedDate.getDate() && weekStart.getMonth() === selectedDate.getMonth() ? 'selected' : '';
    html += `<span class="${selected}">${day}</span>`;
  }
  $('#miniCalendar').innerHTML = `${html}</div>`;
  $('#miniPrev').addEventListener('click', () => changeMonth(-1));
  $('#miniNext').addEventListener('click', () => changeMonth(1));
}

function renderCalendar() {
  const year = weekStart.getFullYear();
  const month = weekStart.getMonth();
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const gridStart = new Date(year, month, 1 - first.getDay());
  const monthTitle = `${monthNames[month]} ${year + 543}`;
  $('#monthTitle').textContent = $('#leaderboardCard')?.hidden === false ? 'Leaderboard' : monthTitle;
  $('#weekHeader').innerHTML = shortDays.map((day) => `<span>${day}</span>`).join('');
  const grid = $('#weekGrid');
  grid.replaceChildren();

  for (let index = 0; index < 42; index += 1) {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
    const dateKey = formatDateKey(date);
    const dayEvents = events.filter((item) => item.date
      ? item.date === dateKey
      : Number(item.day) === (date.getDay() || 7));
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.className = `month-day${date.getMonth() !== month ? ' is-outside' : ''}${date.toDateString() === today.toDateString() ? ' is-today' : ''}${date.toDateString() === selectedDate.toDateString() ? ' is-selected' : ''}`;
    cell.setAttribute('aria-label', `${dayNames[date.getDay()]} ${date.getDate()} ${monthNames[date.getMonth()]}${dayEvents.length ? ` มีกิจกรรม ${dayEvents.length} รายการ` : ''}`);
    const number = document.createElement('span');
    number.className = 'month-day-number';
    number.textContent = date.getDate();
    cell.appendChild(number);
    dayEvents.slice(0, 2).forEach((item) => {
      const preview = document.createElement('span');
      preview.className = `month-event-preview ${colors[item.type] || colors.reading}`;
      preview.textContent = item.title;
      cell.appendChild(preview);
    });
    if (dayEvents.length > 2) {
      const more = document.createElement('span');
      more.className = 'month-event-more';
      more.textContent = `+${dayEvents.length - 2} รายการ`;
      cell.appendChild(more);
    }
    cell.addEventListener('click', () => {
      selectedDate = date;
      if (date.getMonth() !== month || date.getFullYear() !== year) {
        weekStart = new Date(date.getFullYear(), date.getMonth(), 1);
      }
      renderCalendar();
    });
    grid.appendChild(cell);
  }
  renderSelectedDay();
  renderMiniCalendar();
}

function renderSelectedDay() {
  const dateKey = formatDateKey(selectedDate);
  const dayEvents = events.filter((item) => item.date
    ? item.date === dateKey
    : Number(item.day) === (selectedDate.getDay() || 7));
  $('#selectedDayTitle').textContent = `${dayNames[selectedDate.getDay()]} ${selectedDate.getDate()} ${monthNames[selectedDate.getMonth()]}`;
  const list = $('#selectedDayEvents');
  list.replaceChildren();
  if (!dayEvents.length) {
    const empty = document.createElement('p');
    empty.className = 'selected-day-empty';
    empty.textContent = 'วันนี้ยังไม่มีกิจกรรม';
    list.appendChild(empty);
    return;
  }
  dayEvents.sort((a, b) => a.start.localeCompare(b.start)).forEach((item) => {
    const entry = document.createElement('button');
    entry.type = 'button';
    entry.className = `selected-day-event ${colors[item.type] || colors.reading}`;
    const details = document.createElement('span');
    details.className = 'selected-day-event-info';
    const title = document.createElement('strong');
    title.textContent = item.title;
    const description = document.createElement('small');
    description.textContent = `${formatTime(item.start)} - ${formatTime(item.end)}${item.description ? ` · ${item.description}` : ''}`;
    details.append(title, description);
    const edit = document.createElement('span');
    edit.className = 'selected-day-event-edit';
    edit.textContent = 'ดูรายละเอียด ›';
    entry.append(details, edit);
    entry.addEventListener('click', () => openModal(item));
    list.appendChild(entry);
  });
}

function changeMonth(offset) {
  weekStart = new Date(weekStart.getFullYear(), weekStart.getMonth() + offset, 1);
  selectedDate = new Date(weekStart);
  renderCalendar();
}

function openModal(event = null) {
  editingId = event?.id || null;
  $('#modalTitle').textContent = event ? 'แก้ไขตาราง' : 'วางแผนการอ่าน';
  $('#deleteEvent').hidden = !event;
  $('#eventForm').title.value = event?.title || '';
  $('#eventForm').date.value = event?.date || formatDateKey(selectedDate);
  $('#eventForm').type.value = event?.type || 'reading';
  $('#eventForm').start.value = event?.start || '09:00';
  $('#eventForm').end.value = event?.end || '10:00';
  $('#eventForm').description.value = event?.description || '';
  $('#modalBackdrop').hidden = false;
  $('#eventForm').title.focus();
}
function closeModal() { $('#modalBackdrop').hidden = true; }
function closePlanner() { $('#plannerBackdrop').hidden = true; }

function eventDateForToday(event) {
  if (event.date) return new Date(`${event.date}T${event.start}:00`);
  const date = new Date(today);
  date.setDate(date.getDate() + (Number(event.day) - 1 - date.getDay() + 7) % 7);
  return new Date(`${formatDateKey(date)}T${event.start}:00`);
}

function reminderKey(event, date = new Date()) { return `${event.id}-${formatDateKey(date)}`; }

function showReminder(event) {
  reminderEvent = event;
  $('#reminderTitle').textContent = event.title;
  $('#reminderDescription').textContent = event.description || `${formatTime(event.start)} - ${formatTime(event.end)}`;
  $('#reminderBackdrop').hidden = false;
}

function startReading() {
  if (!reminderEvent) return;
  timerRemaining = Math.max(timeToMinutes(reminderEvent.end) - timeToMinutes(reminderEvent.start), 1) * 60;
  timerCompleted = false;
  $('#timerTitle').textContent = reminderEvent.title;
  $('#reminderBackdrop').hidden = true;
  $('#timerBackdrop').hidden = false;
  const updateTimer = () => {
    const hours = Math.floor(timerRemaining / 3600);
    const minutes = Math.floor((timerRemaining % 3600) / 60);
    const seconds = timerRemaining % 60;
    $('#countdown').textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    if (timerRemaining <= 0) { clearInterval(timerInterval); completePetSession(); return; }
    timerRemaining -= 1;
  };
  clearInterval(timerInterval);
  updateTimer();
  timerInterval = setInterval(updateTimer, 1000);
}

function checkReminders() {
  if (reminderEvent || !$('#reminderBackdrop').hidden || !$('#timerBackdrop').hidden || !$('#wardrobeBackdrop').hidden) return;
  const now = new Date();
  const event = events.find((item) => {
    const start = eventDateForToday(item);
    const end = new Date(`${formatDateKey(start)}T${item.end}:00`);
    const key = reminderKey(item, now);
    const snoozedUntil = Number(localStorage.getItem(`studygotchi-snooze-${key}`) || 0);
    return now >= start && now < end && now.getTime() >= snoozedUntil && !localStorage.getItem(`studygotchi-reminded-${key}`);
  });
  if (event) {
    localStorage.setItem(`studygotchi-reminded-${reminderKey(event, now)}`, '1');
    showReminder(event);
  }
}

function updatePlanPreview() {
  const form = $('#plannerForm');
  const days = Number(form.days.value) || 0;
  const start = getTimePickerValue('start');
  const end = getTimePickerValue('end');
  if (!isValidTime(start) || !isValidTime(end) || timeToMinutes(end) <= timeToMinutes(start)) {
    $('#planPreview').textContent = 'กรุณาพิมพ์เวลาเป็น HH:MM เช่น 19:00 และให้เวลาสิ้นสุดหลังเวลาเริ่มต้น';
    return;
  }
  const duration = timeToMinutes(end) - timeToMinutes(start);
  const hours = (duration / 60).toFixed(1).replace('.0', '');
  $('#planPreview').textContent = `ระบบจะสร้าง ${days} เซสชัน รวม ${hours * days} ชั่วโมง วันละ ${hours} ชั่วโมง เริ่มตั้งแต่วันนี้`;
}

$('#createButton').addEventListener('click', () => { $('#plannerBackdrop').hidden = false; updatePlanPreview(); $('#plannerForm').subject.focus(); });
$('#addSelectedDay').addEventListener('click', () => openModal());
$('#closeModal').addEventListener('click', closeModal);
$('#cancelModal').addEventListener('click', closeModal);
$('#modalBackdrop').addEventListener('click', (event) => { if (event.target.id === 'modalBackdrop') closeModal(); });
$('#closePlanner').addEventListener('click', closePlanner);
$('#cancelPlanner').addEventListener('click', closePlanner);
$('#plannerBackdrop').addEventListener('click', (event) => { if (event.target.id === 'plannerBackdrop') closePlanner(); });
$('#plannerForm').addEventListener('input', updatePlanPreview);
$('#plannerForm').addEventListener('change', updatePlanPreview);
$('#plannerForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  data.start = getTimePickerValue('start');
  data.end = getTimePickerValue('end');
  if (!isValidTime(data.start) || !isValidTime(data.end)) return;
  const duration = timeToMinutes(data.end) - timeToMinutes(data.start);
  const days = Number(data.days);
  if (duration <= 0 || days < 1 || days > 60) return;
  for (let index = 0; index < days; index += 1) {
    const date = new Date(plannerToday);
    date.setDate(date.getDate() + index);
    events.push({ id: Date.now() + index, title: `${data.subject} · วันที่ ${index + 1}`, date: formatDateKey(date), start: data.start, end: data.end, type: 'reading', description: `เซสชันที่ ${index + 1} จาก ${days}` });
  }
  saveEvents();
  weekStart = new Date(plannerToday.getFullYear(), plannerToday.getMonth(), 1);
  selectedDate = new Date(plannerToday.getFullYear(), plannerToday.getMonth(), plannerToday.getDate());
  renderCalendar();
  closePlanner();
});
$('#eventForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  if (timeToMinutes(data.end) <= timeToMinutes(data.start)) return;
  if (editingId) events = events.map((item) => item.id === editingId ? { ...item, ...data } : item);
  else events.push({ ...data, id: Date.now() });
  selectedDate = new Date(`${data.date}T00:00:00`);
  weekStart = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
  saveEvents(); renderCalendar(); closeModal();
});
$('#deleteEvent').addEventListener('click', () => { events = events.filter((item) => item.id !== editingId); saveEvents(); renderCalendar(); closeModal(); });
$('#prevWeek').addEventListener('click', () => changeMonth(-1));
$('#nextWeek').addEventListener('click', () => changeMonth(1));
$('#todayButton').addEventListener('click', () => {
  weekStart = new Date(today.getFullYear(), today.getMonth(), 1);
  selectedDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  renderCalendar();
});
$('#leaderboardButton').addEventListener('click', (event) => {
  const showingLeaderboard = event.currentTarget.getAttribute('aria-pressed') === 'true';
  $('#calendarCard')?.toggleAttribute('hidden', !showingLeaderboard);
  $('#leaderboardCard').hidden = showingLeaderboard;
  event.currentTarget.setAttribute('aria-pressed', String(!showingLeaderboard));
  event.currentTarget.textContent = showingLeaderboard ? '🏆 Leaderboard' : 'ปฏิทิน';
  $('#monthTitle').textContent = showingLeaderboard ? `${monthNames[weekStart.getMonth()]} ${weekStart.getFullYear() + 543}` : 'Leaderboard';
  if (!showingLeaderboard) renderLeaderboard();
});
$('#snoozeReminder').addEventListener('click', () => {
  if (!reminderEvent) return;
  const key = reminderKey(reminderEvent);
  localStorage.setItem(`studygotchi-snooze-${key}`, String(Date.now() + 5 * 60 * 1000));
  localStorage.removeItem(`studygotchi-reminded-${key}`);
  reminderEvent = null;
  $('#reminderBackdrop').hidden = true;
});
$('#startReading').addEventListener('click', startReading);
$('#finishReading').addEventListener('click', () => { killPet(); clearInterval(timerInterval); $('#timerBackdrop').hidden = true; reminderEvent = null; });
$('#dressUpButton').addEventListener('click', () => {
  wardrobeMessage = '';
  renderWardrobe();
  $('#wardrobeBackdrop').hidden = false;
});
$('#closeWardrobe').addEventListener('click', () => { $('#wardrobeBackdrop').hidden = true; });
$('#wardrobeBackdrop').addEventListener('click', (event) => {
  if (event.target.id === 'wardrobeBackdrop') $('#wardrobeBackdrop').hidden = true;
});
$('#revivePet').addEventListener('click', () => { pet = { ...pet, alive: true, sessions: 0, level: 1 }; savePet(); renderPet(); });
renderCalendar();
renderPet();
checkReminders();
setInterval(checkReminders, 1000);