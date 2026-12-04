/**
 * @typedef {Object} PhotoItem
 * @property {number} id
 * @property {string} dataUrl
 * @property {string} caption
 * @property {string} logDate
 * @property {string} logStatus
 */

/**
 * @typedef {Object} WorkLogEntry
 * @property {string} id
 * @property {string} date
 * @property {string} location
 * @property {string} status
 * @property {string} startTime
 * @property {string} endTime
 * @property {number} breakMinutes
 * @property {number} netMinutes
 * @property {number} overtimeMinutes
 * @property {string[]} tags
 * @property {string} note
 * @property {number} expense
 * @property {string} expenseNote
 * @property {PhotoItem[]} photos
 * @property {string} updatedAt
 */

/**
 * @typedef {Object} MemoEntry
 * @property {string} id
 * @property {string} title
 * @property {string} body
 * @property {string} updatedAt
 */

/**
 * @typedef {Object} ProfileSettings
 * @property {string} name
 * @property {string} role
 * @property {string} defaultLocation
 */

/**
 * @typedef {Object} SecuritySettings
 * @property {boolean} pinEnabled
 * @property {string} pinCode
 * @property {boolean} confirmDelete
 */

/**
 * @typedef {Object} NotificationSettings
 * @property {boolean} dailyEnabled
 * @property {string} remindTime
 * @property {number} normalHours
 */

/**
 * @typedef {Object} ChatMessage
 * @property {'in' | 'out'} sender
 * @property {string} text
 * @property {string} time
 */

const LOGS_KEY = 'rynex_logs_v5';
const MEMOS_KEY = 'rynex_memos_v5';
const PROFILE_KEY = 'rynex_profile_v5';
const SECURITY_KEY = 'rynex_security_v5';
const NOTIF_KEY = 'rynex_notif_v5';
const THEME_KEY = 'rynex_theme_v5';

// File QR statis di folder proyek agar langsung tampil di semua perangkat pengunjung
const SAWERIA_QR_PATH = './qr-dana.png';

// Endpoint relay server/form Anda (isi URL endpoint server/form Anda; alamat email disimpan di sisi server)
const SAWERIA_PROOF_ENDPOINT = '/api/saweria-proof';

// URL formulir Jotform tujuan
const SAWERIA_JOTFORM_URL = 'https://form.jotform.com/263345155142048';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
const GREETING_TEXT = 'hai,ada yang bisa Ryan bantu hari ini?';
const FORBIDDEN_REPLY = 'Pertanyaan di luar aplikasi RYNEX tidak boleh dijawab oleh sistem.';

/** @type {'dark' | 'light'} */
let currentTheme = localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';

/** @type {WorkLogEntry[]} */
let logs = /** @type {WorkLogEntry[]} */ (JSON.parse(localStorage.getItem(LOGS_KEY) || '[]'));

/** @type {MemoEntry[]} */
let memos = /** @type {MemoEntry[]} */ (JSON.parse(localStorage.getItem(MEMOS_KEY) || '[]'));

/** @type {ProfileSettings} */
let profileSettings = {
  name: '',
  role: '',
  defaultLocation: '',
  ...(JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}'))
};

/** @type {SecuritySettings} */
let securitySettings = {
  pinEnabled: false,
  pinCode: '',
  confirmDelete: true,
  ...(JSON.parse(localStorage.getItem(SECURITY_KEY) || '{}'))
};

/** @type {NotificationSettings} */
let notifSettings = {
  dailyEnabled: false,
  remindTime: '17:05',
  normalHours: 8,
  ...(JSON.parse(localStorage.getItem(NOTIF_KEY) || '{}'))
};

/** @type {ChatMessage[]} */
let ryanMessages = [
  {
    sender: 'in',
    text: GREETING_TEXT,
    time: getClockTime()
  }
];

let currentStatus = 'Hadir';
/** @type {PhotoItem[]} */
let currentPhotos = [];
let historyFilter = 'ALL';
let showAllPhotosGallery = false;
let settingsDrawerOpen = false;
let saweriaQrOpen = false;
/** @type {number | null} */
let toastTimer = null;

/**
 * Mengambil elemen DOM berdasarkan ID.
 * @param {string} id
 * @returns {HTMLElement | null}
 */
function byId(id) {
  return document.getElementById(id);
}

/**
 * Mengambil elemen form control berdasarkan ID.
 * @param {string} id
 * @returns {(HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) | null}
 */
function inputById(id) {
  const el = document.getElementById(id);
  if (
    el instanceof HTMLInputElement ||
    el instanceof HTMLSelectElement ||
    el instanceof HTMLTextAreaElement
  ) {
    return el;
  }
  return null;
}

/**
 * Mengembalikan jam HH:MM saat ini.
 * @returns {string}
 */
function getClockTime() {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Memicu animasi nyala singkat pada elemen interaktif.
 * @param {HTMLElement | null | undefined} el
 * @param {string} [animClass='anim-glow']
 * @returns {void}
 */
function triggerGlowAnim(el, animClass = 'anim-glow') {
  if (!el) return;
  el.classList.remove(animClass);
  void el.offsetWidth;
  el.classList.add(animClass);
  window.setTimeout(() => {
    el.classList.remove(animClass);
  }, 440);
}

/**
 * Memformat tanggal YYYY-MM-DD menjadi DD-Bulan-YYYY (misal: 02-Des-2026).
 * @param {string} isoDate
 * @returns {string}
 */
function formatDashMonthDate(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '';
  const [yyyy, mm, dd] = isoDate.split('-');
  const monthIdx = Math.max(0, Math.min(11, (parseInt(mm, 10) || 1) - 1));
  return `${dd}-${SHORT_MONTHS[monthIdx]}-${yyyy}`;
}

/**
 * Mengembalikan tanggal hari ini berformat YYYY-MM-DD.
 * @returns {string}
 */
function getTodayISO() {
  const now = new Date();
  const yyyy = String(now.getFullYear());
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Mengembalikan bulan berjalan berformat YYYY-MM.
 * @returns {string}
 */
function getCurrentMonthISO() {
  return getTodayISO().slice(0, 7);
}

/**
 * Menampilkan toast singkat dan otomatis menghilang.
 * @param {string} msg
 * @returns {void}
 */
function showToast(msg) {
  const toast = byId('toast');
  const toastMsg = byId('toastMsg');
  if (!toast || !toastMsg) return;

  toastMsg.textContent = msg;
  toast.classList.remove('toast-hidden');
  toast.classList.add('toast-visible');

  if (toastTimer !== null) {
    window.clearTimeout(toastTimer);
  }
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('toast-visible');
    toast.classList.add('toast-hidden');
    toastTimer = null;
  }, 2200);
}

/**
 * Menerapkan Mode Gelap atau Mode Terang ke seluruh tampilan RYNEX.
 * @param {'dark' | 'light'} mode
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function setThemeMode(mode, btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  currentTheme = mode === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', currentTheme);
  localStorage.setItem(THEME_KEY, currentTheme);

  const darkBtn = byId('themeBtnDark');
  const lightBtn = byId('themeBtnLight');
  if (darkBtn) darkBtn.classList.toggle('is-selected', currentTheme === 'dark');
  if (lightBtn) lightBtn.classList.toggle('is-selected', currentTheme === 'light');

  selectStatus(currentStatus);
  setHistoryFilter(historyFilter);
  showToast(currentTheme === 'dark' ? 'Mode Gelap aktif' : 'Mode Terang aktif');
}

/**
 * Inisialisasi aplikasi RYNEX.
 * @returns {void}
 */
function init() {
  localStorage.removeItem('rynex_dana_qr_v1');

  document.documentElement.setAttribute('data-theme', currentTheme);
  const darkBtn = byId('themeBtnDark');
  const lightBtn = byId('themeBtnLight');
  if (darkBtn) darkBtn.classList.toggle('is-selected', currentTheme === 'dark');
  if (lightBtn) lightBtn.classList.toggle('is-selected', currentTheme === 'light');

  const todayBadge = byId('todayDateBadge');
  if (todayBadge) {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mon = SHORT_MONTHS[now.getMonth()];
    todayBadge.textContent = `${dd}-${mon}`;
  }

  const dateInput = inputById('inputDate');
  const monthInput = inputById('rekapMonth');
  if (dateInput) dateInput.value = getTodayISO();
  if (monthInput) monthInput.value = getCurrentMonthISO();

  onDateChange();
  hydrateSettingsInputs();
  checkPinLockOnStart();
  selectStatus('Hadir');
  setHistoryFilter('ALL');
  calculateDuration();
  switchTab('beranda');
  updateAllViews();
}

// ==================== FITUR BARU SAWERIA (BUKA QR, SIMPAN & BUKTI TRANSAKSI) ====================

/**
 * Membuka atau menutup panel QR Saweria.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function toggleSaweriaQr(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  saweriaQrOpen = !saweriaQrOpen;

  const panel = byId('saweriaQrPanel');
  const toggleBtn = byId('toggleSaweriaQrBtn');
  if (panel) panel.classList.toggle('hidden', !saweriaQrOpen);
  if (toggleBtn) {
    toggleBtn.textContent = saweriaQrOpen ? 'Tutup QR' : 'Buka QR';
  }
}

/**
 * Menyimpan file gambar QR (./qr-dana.png) ke perangkat pengunjung
 * lalu menampilkan area kirim bukti transaksi.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function saveSaweriaQr(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');

  const a = document.createElement('a');
  a.href = SAWERIA_QR_PATH;
  a.download = 'QR-DANA-RYAN.png';
  document.body.appendChild(a);
  a.click();
  a.remove();

  const proofBox = byId('saweriaProofBox');
  const thankBox = byId('saweriaThankYouBox');
  const submitBtn = byId('saweriaSubmitProofBtn');
  if (submitBtn instanceof HTMLButtonElement) {
    submitBtn.textContent = 'KIRIM FOTO';
  }
  if (thankBox) thankBox.classList.add('hidden');
  if (proofBox) proofBox.classList.remove('hidden');

  showToast('Gambar QR disimpan');
}

/**
 * Memperbarui label nama file bukti transaksi yang dipilih tanpa menampilkan preview gambar.
 * @param {Event} event
 * @returns {void}
 */
function onSaweriaFilePicked(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  const file = target.files?.[0];
  const labelEl = byId('saweriaFileLabel');
  if (!labelEl) return;

  labelEl.textContent = file
    ? `File siap dikirim: ${file.name}`
    : 'Pilih Foto Bukti Transaksi';
}

/**
 * Mengompres foto bukti transaksi menjadi Blob sebelum dikirim ke endpoint server.
 * @param {File} file
 * @returns {Promise<Blob>}
 */
function compressProofToBlob(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = typeof e.target?.result === 'string' ? e.target.result : '';
      if (!src) {
        resolve(file);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 1000;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => resolve(blob || file),
          'image/jpeg',
          0.8
        );
      };
      img.onerror = () => resolve(file);
      img.src = src;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}

/**
 * Mengarahkan pengguna ke formulir Jotform untuk mengirim bukti transaksi,
 * lalu memunculkan animasi kartun terima kasih.
 * @param {Event} event
 * @returns {Promise<void>}
 */
async function submitSaweriaProof(event) {
  event.preventDefault();

  const submitBtn = byId('saweriaSubmitProofBtn');
  const proofBox = byId('saweriaProofBox');
  const thankBox = byId('saweriaThankYouBox');

  if (submitBtn instanceof HTMLButtonElement) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Membuka Form...';
  }

  let opened = false;
  try {
    window.open(SAWERIA_JOTFORM_URL, '_blank', 'noopener,noreferrer');
    opened = true;
  } catch {
    showToast('Gagal membuka halaman Jotform. Coba lagi ya.');
  } finally {
    if (submitBtn instanceof HTMLButtonElement) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'KIRIM FOTO';
    }

    if (opened) {
      if (proofBox) proofBox.classList.add('hidden');
      if (thankBox) thankBox.classList.remove('hidden');
      showToast('Lanjutkan kirim bukti di halaman Jotform');
    }
  }
}

// ==================== PIN SECURITY ====================

/**
 * Memeriksa apakah layar kunci PIN perlu ditampilkan saat start.
 * @returns {void}
 */
function checkPinLockOnStart() {
  const lockScreen = byId('pinLockScreen');
  if (!lockScreen) return;
  if (securitySettings.pinEnabled && securitySettings.pinCode) {
    lockScreen.classList.remove('hidden');
  } else {
    lockScreen.classList.add('hidden');
  }
}

/**
 * Mengunci aplikasi secara manual jika PIN sudah diatur.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function lockNowWithPin(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  if (!securitySettings.pinEnabled || !securitySettings.pinCode) {
    showToast('Aktifkan & simpan PIN dulu');
    return;
  }
  const lockScreen = byId('pinLockScreen');
  if (lockScreen) lockScreen.classList.remove('hidden');
  showToast('Aplikasi dikunci');
}

/**
 * Membuka layar kunci PIN jika kode cocok.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function unlockWithPin(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  const input = inputById('pinUnlockInput');
  const lockScreen = byId('pinLockScreen');
  const entered = input ? input.value.trim() : '';

  if (entered === securitySettings.pinCode) {
    if (input) input.value = '';
    if (lockScreen) lockScreen.classList.add('hidden');
    showToast('Akses dibuka');
  } else {
    showToast('PIN tidak sesuai');
  }
}

// ==================== 5-TAB NAVIGATION (SINKRON DENGAN INDIKATOR AKTIF) ====================

/**
 * Berpindah tab pada 5-tab bottom bar (memo, rekap, beranda, wawasan, saya).
 * @param {'memo' | 'rekap' | 'beranda' | 'wawasan' | 'saya'} tab
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function switchTab(tab, btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');

  /** @type {Array<'memo' | 'rekap' | 'beranda' | 'wawasan' | 'saya'>} */
  const allTabs = ['memo', 'rekap', 'beranda', 'wawasan', 'saya'];
  allTabs.forEach((t) => {
    const sec = byId(`tab-${t}`);
    if (sec) sec.classList.toggle('hidden', t !== tab);

    const navBtn = byId(`nav-${t}`);
    if (navBtn) {
      navBtn.classList.toggle('is-active', t === tab);
    }
  });

  const centerBadge = byId('nav-beranda-badge');
  if (centerBadge) {
    if (tab === 'beranda') {
      triggerGlowAnim(centerBadge, 'anim-glow');
      centerBadge.style.transform = 'scale(1.04)';
    } else {
      centerBadge.style.transform = 'scale(1)';
    }
  }

  if (tab === 'memo') renderMemos();
  if (tab === 'rekap') {
    renderRekap();
    renderHistory();
    renderAllPhotosGallery();
  }
  if (tab === 'wawasan') renderInsights();
  if (tab === 'saya') {
    hydrateSettingsInputs();
  }
}

// ==================== ANIMASI FOLDER/BERKAS KE REKAP & WAWASAN ====================

/**
 * Meluncurkan dua berkas/folder dari tombol simpan menuju tab Rekap dan Wawasan.
 * @param {HTMLElement | null | undefined} originEl
 * @returns {void}
 */
function launchFoldersToRekapAndWawasan(originEl) {
  const originRect = originEl
    ? originEl.getBoundingClientRect()
    : { left: window.innerWidth * 0.5, top: window.innerHeight * 0.65, width: 120, height: 40 };

  const startX = originRect.left + originRect.width * 0.5 - 32;
  const startY = originRect.top + originRect.height * 0.25;

  /** @type {Array<{ label: string, targetId: string, dxFallback: number }>} */
  const targets = [
    { label: 'Berkas · Rekap', targetId: 'nav-rekap', dxFallback: -90 },
    { label: 'Berkas · Wawasan', targetId: 'nav-wawasan', dxFallback: 90 }
  ];

  targets.forEach((item) => {
    const chip = document.createElement('div');
    chip.className = 'flying-folder';
    chip.textContent = item.label;
    chip.style.left = `${startX}px`;
    chip.style.top = `${startY}px`;
    chip.style.opacity = '1';
    chip.style.transform = 'translate3d(0, 0, 0) scale(0.95)';
    document.body.appendChild(chip);

    const destEl = byId(item.targetId);
    const destRect = destEl ? destEl.getBoundingClientRect() : null;
    const dx = destRect ? (destRect.left + destRect.width * 0.5 - 32 - startX) : item.dxFallback;
    const dy = destRect ? (destRect.top + 8 - startY) : 140;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        chip.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(0.72)`;
        chip.style.opacity = '0';
      });
    });

    window.setTimeout(() => {
      chip.remove();
    }, 740);
  });
}

// ==================== BERANDA: FORM, TANGGAL, ISI HARI BIASA & DUPLIKAT ====================

/**
 * Memeriksa apakah tanggal yang dipilih sudah memiliki log tersimpan.
 * @returns {void}
 */
function onDateChange() {
  const iso = inputById('inputDate')?.value || '';
  const editingId = inputById('editingId')?.value || '';
  const noticeEl = byId('duplicateDateNotice');
  if (!noticeEl) return;

  const matched = logs.filter((entry) => entry.date === iso && entry.id !== editingId);
  if (iso && matched.length > 0) {
    noticeEl.textContent = `Sudah ada ${matched.length} log pada ${formatDashMonthDate(iso)}`;
    noticeEl.classList.remove('hidden');
  } else {
    noticeEl.textContent = '';
    noticeEl.classList.add('hidden');
  }
}

/**
 * Menyesuaikan input Tanggal Kerja ke tanggal hari ini dengan animasi putar menyala.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function setDateToToday(btnEl) {
  triggerGlowAnim(btnEl, 'anim-spin-glow');
  const dateEl = inputById('inputDate');
  if (!dateEl) return;
  dateEl.value = getTodayISO();
  onDateChange();
  showToast('Tanggal disesuaikan ke hari ini');
}

/**
 * Mengisi otomatis tanggal hari ini, lokasi, status Hadir, dan jam kerja biasa
 * tanpa mengisi Tag, Catatan, dan Biaya/Reimburse.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function fillNormalDay(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  const dateEl = inputById('inputDate');
  const locEl = inputById('inputLocation');
  const startEl = inputById('inputStart');
  const endEl = inputById('inputEnd');
  const breakEl = inputById('inputBreak');

  if (dateEl) dateEl.value = getTodayISO();
  if (locEl && !locEl.value.trim()) {
    const lastLoc = logs.find((item) => item.location && item.location.trim())?.location || '';
    locEl.value = profileSettings.defaultLocation || lastLoc || 'Kantor';
  }
  if (startEl) startEl.value = '08:00';
  if (endEl) endEl.value = '17:00';
  if (breakEl) breakEl.value = '60';

  onDateChange();
  selectStatus('Hadir');
  calculateDuration();
  showToast('Data hari biasa terisi otomatis');
}

/**
 * Menyalin detail dari log terakhir ke form Beranda dengan tanggal hari ini.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function duplicateLastLog(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  if (logs.length === 0) {
    showToast('Belum ada log sebelumnya');
    return;
  }
  const latest = logs[0];
  const dateEl = inputById('inputDate');
  const locEl = inputById('inputLocation');
  const startEl = inputById('inputStart');
  const endEl = inputById('inputEnd');
  const breakEl = inputById('inputBreak');
  const tagsEl = inputById('inputTags');
  const noteEl = inputById('inputNote');
  const expEl = inputById('inputExpense');
  const expNoteEl = inputById('inputExpenseNote');

  if (dateEl) dateEl.value = getTodayISO();
  if (locEl) locEl.value = latest.location || '';
  if (startEl) startEl.value = latest.startTime || '08:00';
  if (endEl) endEl.value = latest.endTime || '17:00';
  if (breakEl) breakEl.value = String(latest.breakMinutes ?? 60);
  if (tagsEl) tagsEl.value = (latest.tags || []).join(', ');
  if (noteEl) noteEl.value = latest.note || '';
  if (expEl) expEl.value = latest.expense ? String(latest.expense) : '';
  if (expNoteEl) expNoteEl.value = latest.expenseNote || '';

  onDateChange();
  selectStatus(latest.status || 'Hadir');
  calculateDuration();
  showToast('Log terakhir disalin');
}

/**
 * Memilih status kehadiran aktif (Hadir, Izin, Sakit, Lembur).
 * @param {string} status
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function selectStatus(status, btnEl) {
  if (btnEl) triggerGlowAnim(btnEl, 'anim-glow');
  currentStatus = status;
  const inactiveBg = currentTheme === 'light' ? '#f1f5f9' : '#162036';
  const inactiveColor = currentTheme === 'light' ? '#0f172a' : '#ffffff';
  const inactiveBorder = currentTheme === 'light' ? 'rgba(15, 23, 42, 0.22)' : 'rgba(148, 163, 184, 0.28)';

  document.querySelectorAll('.status-pill').forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    const active = node.dataset.status === status;
    node.style.background = active
      ? 'linear-gradient(135deg, #4f46e5 0%, #06b6d4 100%)'
      : inactiveBg;
    node.style.color = active ? '#ffffff' : inactiveColor;
    node.style.borderColor = active ? 'transparent' : inactiveBorder;
  });
  calculateDuration();
}

/**
 * Menghitung durasi kerja bersih dan lembur dalam menit.
 * @returns {{ netMinutes: number, overtimeMinutes: number }}
 */
function calculateDuration() {
  const durBadge = byId('durationBadge');
  const otBadge = byId('overtimeBadge');
  const boxEl = byId('timeCalcBox');
  const isLeaveOrSick = currentStatus === 'Izin' || currentStatus === 'Sakit';

  if (boxEl) {
    boxEl.classList.toggle('is-dimmed', isLeaveOrSick);
  }

  if (isLeaveOrSick) {
    if (durBadge) durBadge.textContent = '0j 00m';
    if (otBadge) otBadge.classList.add('hidden');
    return { netMinutes: 0, overtimeMinutes: 0 };
  }

  const startVal = inputById('inputStart')?.value || '08:00';
  const endVal = inputById('inputEnd')?.value || '17:00';
  const breakMin = parseInt(inputById('inputBreak')?.value || '0', 10) || 0;

  const [sh, sm] = startVal.split(':').map(Number);
  const [eh, em] = endVal.split(':').map(Number);

  let totalMin = ((eh || 0) * 60 + (em || 0)) - ((sh || 0) * 60 + (sm || 0));
  if (totalMin < 0) totalMin += 24 * 60;
  const netMinutes = Math.max(0, totalMin - breakMin);

  const normalMin = Math.max(60, (Number(notifSettings.normalHours) || 8) * 60);
  const overtimeMinutes = currentStatus === 'Lembur'
    ? netMinutes
    : Math.max(0, netMinutes - normalMin);

  if (durBadge) {
    const h = Math.floor(netMinutes / 60);
    const m = netMinutes % 60;
    durBadge.textContent = `${h}j ${String(m).padStart(2, '0')}m`;
  }

  if (otBadge) {
    if (overtimeMinutes > 0) {
      otBadge.textContent = `+${(overtimeMinutes / 60).toFixed(1)}j lembur`;
      otBadge.classList.remove('hidden');
    } else {
      otBadge.classList.add('hidden');
    }
  }

  return { netMinutes, overtimeMinutes };
}

/**
 * Mengambil koordinat GPS untuk kolom lokasi.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function detectLocation(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  if (!navigator.geolocation) {
    showToast('Perangkat tidak mendukung GPS');
    return;
  }
  showToast('Mendeteksi lokasi...');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const lat = pos.coords.latitude.toFixed(4);
      const lon = pos.coords.longitude.toFixed(4);
      const locEl = inputById('inputLocation');
      if (locEl) locEl.value = `GPS (${lat}, ${lon})`;
      showToast('Lokasi GPS terpasang');
    },
    () => showToast('Izin lokasi tidak aktif')
  );
}

// ==================== CRUD LOG ABSENSI ====================

/**
 * Menyimpan log baru atau memperbarui log yang sedang diedit, lalu meluncurkan animasi berkas.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function saveLog(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  const date = inputById('inputDate')?.value || '';
  if (!date) {
    showToast('Pilih tanggal kerja terlebih dahulu');
    return;
  }

  launchFoldersToRekapAndWawasan(btnEl || byId('saveLogBtn'));

  const { netMinutes, overtimeMinutes } = calculateDuration();
  const editingId = inputById('editingId')?.value || '';
  const tagsRaw = inputById('inputTags')?.value || '';

  /** @type {WorkLogEntry} */
  const entry = {
    id: editingId || String(Date.now()),
    date,
    location: (inputById('inputLocation')?.value || '').trim(),
    status: currentStatus,
    startTime: inputById('inputStart')?.value || '08:00',
    endTime: inputById('inputEnd')?.value || '17:00',
    breakMinutes: parseInt(inputById('inputBreak')?.value || '0', 10) || 0,
    netMinutes,
    overtimeMinutes,
    tags: tagsRaw.split(',').map((t) => t.trim()).filter(Boolean),
    note: (inputById('inputNote')?.value || '').trim(),
    expense: parseInt(inputById('inputExpense')?.value || '0', 10) || 0,
    expenseNote: (inputById('inputExpenseNote')?.value || '').trim(),
    photos: currentPhotos.map((p) => ({
      ...p,
      logDate: date,
      logStatus: currentStatus
    })),
    updatedAt: new Date().toISOString()
  };

  if (editingId) {
    const idx = logs.findIndex((item) => item.id === editingId);
    if (idx !== -1) logs[idx] = entry;
    showToast('Log berhasil diperbarui');
  } else {
    logs.unshift(entry);
    showToast('Log absensi tersimpan');
  }

  logs.sort((a, b) => b.date.localeCompare(a.date));
  localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  resetForm();
  updateAllViews();
}

/**
 * Mereset formulir di tab Beranda.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function resetForm(btnEl) {
  if (btnEl) triggerGlowAnim(btnEl, 'anim-glow');
  const editingEl = inputById('editingId');
  const titleEl = byId('formTitle');
  const saveLabelEl = byId('saveBtnLabel');
  const dateEl = inputById('inputDate');
  const locEl = inputById('inputLocation');
  const startEl = inputById('inputStart');
  const endEl = inputById('inputEnd');
  const breakEl = inputById('inputBreak');
  const tagsEl = inputById('inputTags');
  const noteEl = inputById('inputNote');
  const expEl = inputById('inputExpense');
  const expNoteEl = inputById('inputExpenseNote');

  if (editingEl) editingEl.value = '';
  if (titleEl) titleEl.textContent = 'Catat Log Harian';
  if (saveLabelEl) saveLabelEl.textContent = 'Simpan Log Absensi';
  if (dateEl) dateEl.value = getTodayISO();
  if (locEl) locEl.value = '';
  if (startEl) startEl.value = '08:00';
  if (endEl) endEl.value = '17:00';
  if (breakEl) breakEl.value = '60';
  if (tagsEl) tagsEl.value = '';
  if (noteEl) noteEl.value = '';
  if (expEl) expEl.value = '';
  if (expNoteEl) expNoteEl.value = '';

  currentPhotos = [];
  renderPhotoPreviews();
  onDateChange();
  selectStatus('Hadir');
}

/**
 * Memuat entri log ke form Beranda untuk diedit.
 * @param {string} id
 * @returns {void}
 */
function editLog(id) {
  const item = logs.find((entry) => entry.id === id);
  if (!item) return;

  const editingEl = inputById('editingId');
  const titleEl = byId('formTitle');
  const saveLabelEl = byId('saveBtnLabel');
  const dateEl = inputById('inputDate');
  const locEl = inputById('inputLocation');
  const startEl = inputById('inputStart');
  const endEl = inputById('inputEnd');
  const breakEl = inputById('inputBreak');
  const tagsEl = inputById('inputTags');
  const noteEl = inputById('inputNote');
  const expEl = inputById('inputExpense');
  const expNoteEl = inputById('inputExpenseNote');

  if (editingEl) editingEl.value = item.id;
  if (titleEl) titleEl.textContent = 'Edit Log Kerja';
  if (saveLabelEl) saveLabelEl.textContent = 'Simpan Perubahan';
  if (dateEl) dateEl.value = item.date;
  if (locEl) locEl.value = item.location || '';
  if (startEl) startEl.value = item.startTime || '08:00';
  if (endEl) endEl.value = item.endTime || '17:00';
  if (breakEl) breakEl.value = String(item.breakMinutes ?? 60);
  if (tagsEl) tagsEl.value = (item.tags || []).join(', ');
  if (noteEl) noteEl.value = item.note || '';
  if (expEl) expEl.value = item.expense ? String(item.expense) : '';
  if (expNoteEl) expNoteEl.value = item.expenseNote || '';

  currentPhotos = [...(item.photos || [])];
  renderPhotoPreviews();
  onDateChange();
  selectStatus(item.status || 'Hadir');
  switchTab('beranda');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Menghapus satu entri log berdasarkan ID.
 * @param {string} id
 * @returns {void}
 */
function deleteLog(id) {
  if (securitySettings.confirmDelete && !window.confirm('Hapus log kerja ini?')) {
    return;
  }
  logs = logs.filter((entry) => entry.id !== id);
  localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  updateAllViews();
  showToast('Log dihapus');
}

// ==================== BUKTI FOTO (GALERI SAJA + SEMUA FOTO) ====================

/**
 * Mengunggah foto dari galeri dengan kompresi dan watermark opsional.
 * @param {Event} event
 * @returns {void}
 */
function handlePhotoUpload(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;

  const files = Array.from(target.files || []);
  const wmInput = inputById('watermarkCheck');
  const addWatermark = wmInput instanceof HTMLInputElement ? wmInput.checked : true;
  const dateStr = inputById('inputDate')?.value || getTodayISO();
  const formattedDate = formatDashMonthDate(dateStr);
  const locStr = inputById('inputLocation')?.value.trim() || '';

  files.forEach((file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const srcUrl = typeof e.target?.result === 'string' ? e.target.result : '';
      if (!srcUrl) return;

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxW = 900;
        const scale = Math.min(1, maxW / img.width);
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        if (addWatermark) {
          const timeNow = getClockTime();
          const label = `RYNEX · ${formattedDate} ${timeNow}${locStr ? ' · ' + locStr : ''}`;
          ctx.fillStyle = 'rgba(9, 13, 22, 0.78)';
          ctx.fillRect(0, canvas.height - 28, canvas.width, 28);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText(label, 10, canvas.height - 9);
        }

        const dataUrl = canvas.toDataURL('image/jpeg', 0.76);
        currentPhotos.push({
          id: Date.now() + Math.random(),
          dataUrl,
          caption: file.name.replace(/\.[^/.]+$/, ''),
          logDate: dateStr,
          logStatus: currentStatus
        });
        renderPhotoPreviews();
        showToast('Foto ditambahkan');
      };
      img.src = srcUrl;
    };
    reader.readAsDataURL(file);
  });

  target.value = '';
}

/**
 * Menghapus foto pratinjau di tab Rekap.
 * @param {number} idx
 * @returns {void}
 */
function removePhotoPreview(idx) {
  currentPhotos.splice(idx, 1);
  renderPhotoPreviews();
}

/**
 * Merender pratinjau foto baru/aktif di tab Rekap.
 * @returns {void}
 */
function renderPhotoPreviews() {
  const grid = byId('photoPreviewGrid');
  if (!grid) return;

  grid.innerHTML = '';
  currentPhotos.forEach((photo, idx) => {
    const box = document.createElement('div');
    box.className = 'relative rounded-xl overflow-hidden border border-hairline aspect-square anim-pop';

    const img = document.createElement('img');
    img.src = photo.dataUrl;
    img.alt = photo.caption || 'Bukti foto';
    img.className = 'w-full h-full object-cover cursor-pointer';
    img.addEventListener('click', () => openPhotoModal(photo.dataUrl, `${formatDashMonthDate(photo.logDate || '')} · ${photo.caption || 'Bukti Foto'}`));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.textContent = '✕';
    delBtn.style.position = 'absolute';
    delBtn.style.top = '6px';
    delBtn.style.right = '6px';
    delBtn.style.width = '22px';
    delBtn.style.height = '22px';
    delBtn.style.borderRadius = '9999px';
    delBtn.style.fontSize = '11px';
    delBtn.style.background = 'rgba(9, 13, 22, 0.85)';
    delBtn.style.color = '#ffffff';
    delBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      removePhotoPreview(idx);
    });

    box.appendChild(img);
    box.appendChild(delBtn);
    grid.appendChild(box);
  });
}

/**
 * Membuka atau menutup galeri semua foto bukti tersimpan di tab Rekap.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function toggleAllPhotosGallery(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  showAllPhotosGallery = !showAllPhotosGallery;
  const gallery = byId('allPhotosGallery');
  const btn = byId('toggleGalleryBtn');

  if (gallery) {
    gallery.classList.toggle('hidden', !showAllPhotosGallery);
  }
  if (btn) {
    btn.textContent = showAllPhotosGallery ? 'Sembunyikan' : 'Tampilkan Semua';
  }
  if (showAllPhotosGallery) {
    renderAllPhotosGallery();
  }
}

/**
 * Merender seluruh foto bukti yang tersimpan di seluruh log.
 * @returns {void}
 */
function renderAllPhotosGallery() {
  const gallery = byId('allPhotosGallery');
  const badge = byId('rekapPhotoCountBadge');
  if (!gallery) return;

  /** @type {Array<{ photo: PhotoItem, date: string, status: string }>} */
  const collected = [];
  logs.forEach((entry) => {
    (entry.photos || []).forEach((photo) => {
      collected.push({
        photo,
        date: photo.logDate || entry.date,
        status: photo.logStatus || entry.status
      });
    });
  });

  if (badge) {
    badge.textContent = `${collected.length} Foto`;
  }

  gallery.innerHTML = '';
  if (collected.length === 0) {
    gallery.innerHTML = '<p class="col-span-3 text-xs text-muted py-2">Belum ada foto bukti tersimpan.</p>';
    return;
  }

  collected.forEach(({ photo, date, status }) => {
    const prettyDate = formatDashMonthDate(date);
    const itemBox = document.createElement('div');
    itemBox.className = 'relative rounded-xl overflow-hidden border border-hairline aspect-square cursor-pointer anim-pop';

    const img = document.createElement('img');
    img.src = photo.dataUrl;
    img.alt = `${prettyDate} (${status})`;
    img.className = 'w-full h-full object-cover';

    const cap = document.createElement('div');
    cap.textContent = `${prettyDate} · ${status}`;
    cap.style.position = 'absolute';
    cap.style.left = '0';
    cap.style.right = '0';
    cap.style.bottom = '0';
    cap.style.padding = '3px 6px';
    cap.style.fontSize = '10px';
    cap.style.fontWeight = '700';
    cap.style.color = '#ffffff';
    cap.style.background = 'rgba(9, 13, 22, 0.82)';

    itemBox.addEventListener('click', () => openPhotoModal(photo.dataUrl, `${prettyDate} · ${status}`));
    itemBox.appendChild(img);
    itemBox.appendChild(cap);
    gallery.appendChild(itemBox);
  });
}

// ==================== REKAP & RIWAYAT ====================

/**
 * Mengatur filter status pada Riwayat di tab Rekap.
 * @param {string} filter
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function setHistoryFilter(filter, btnEl) {
  if (btnEl) triggerGlowAnim(btnEl, 'anim-glow');
  historyFilter = filter;
  const inactiveBg = currentTheme === 'light' ? '#f1f5f9' : '#162036';
  const inactiveColor = currentTheme === 'light' ? '#0f172a' : '#ffffff';
  const inactiveBorder = currentTheme === 'light' ? 'rgba(15, 23, 42, 0.22)' : 'rgba(148, 163, 184, 0.28)';

  document.querySelectorAll('.filter-pill').forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    const active = node.dataset.filter === filter;
    node.style.background = active
      ? 'linear-gradient(135deg, #4f46e5 0%, #06b6d4 100%)'
      : inactiveBg;
    node.style.color = active ? '#ffffff' : inactiveColor;
    node.style.borderColor = active ? 'transparent' : inactiveBorder;
  });
  renderHistory();
}

/**
 * Merender rekapitulasi bulanan di tab Rekap.
 * @returns {void}
 */
function renderRekap() {
  const monthVal = inputById('rekapMonth')?.value || getCurrentMonthISO();
  const monthLogs = logs.filter((entry) => entry.date.startsWith(monthVal));

  const totalNetMin = monthLogs.reduce((acc, item) => acc + (item.netMinutes || 0), 0);
  const totalOtMin = monthLogs.reduce((acc, item) => acc + (item.overtimeMinutes || 0), 0);
  const totalExpense = monthLogs.reduce((acc, item) => acc + (item.expense || 0), 0);
  const activeDays = monthLogs.filter((item) => item.status !== 'Izin' && item.status !== 'Sakit').length;

  const totalHrs = (totalNetMin / 60).toFixed(1);
  const otHrs = (totalOtMin / 60).toFixed(1);
  const avgHrs = activeDays > 0 ? (totalNetMin / 60 / activeDays).toFixed(1) : '0.0';

  const totalHoursEl = byId('rekapTotalHours');
  const avgHoursEl = byId('rekapAvgHours');
  const otHoursEl = byId('rekapOvertimeHours');
  const expEl = byId('rekapExpenseTotal');
  const narrativeEl = byId('rekapNarrative');

  if (totalHoursEl) totalHoursEl.textContent = `${totalHrs} Jam`;
  if (avgHoursEl) avgHoursEl.textContent = `Rata-rata ${avgHrs} jam/hari aktif`;
  if (otHoursEl) otHoursEl.textContent = `+${otHrs} Jam`;
  if (expEl) expEl.textContent = `Reimburse: Rp ${totalExpense.toLocaleString('id-ID')}`;

  /** @type {Array<'Hadir' | 'Izin' | 'Sakit' | 'Lembur'>} */
  const statuses = ['Hadir', 'Izin', 'Sakit', 'Lembur'];
  const breakdownEl = byId('rekapStatusBreakdown');
  if (breakdownEl) {
    breakdownEl.innerHTML = statuses.map((st) => {
      const count = monthLogs.filter((item) => item.status === st).length;
      const pct = monthLogs.length > 0 ? Math.round((count / monthLogs.length) * 100) : 0;
      return `
        <div class="space-y-1">
          <div class="flex justify-between text-xs font-bold">
            <span class="text-strong">${st}</span>
            <span class="text-muted tabular-nums">${count} hari (${pct}%)</span>
          </div>
          <div class="w-full rounded-full overflow-hidden">
            <div class="h-full rounded-full" style="width: ${pct}%"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  const [yStr, mStr] = monthVal.split('-');
  const monthNameLabel = `${SHORT_MONTHS[Math.max(0, (parseInt(mStr || '1', 10) || 1) - 1)]}-${yStr || ''}`;

  if (narrativeEl) {
    narrativeEl.textContent = monthLogs.length === 0
      ? `Belum ada log tercatat untuk periode ${monthNameLabel}.`
      : `Periode ${monthNameLabel} mencatat ${monthLogs.length} log (${activeDays} hari aktif), total ${totalHrs} jam kerja bersih, dan akumulasi lembur +${otHrs} jam.`;
  }
}

/**
 * Menyalin teks rekap bulanan aktif ke clipboard.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function copyRekapText(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  const monthVal = inputById('rekapMonth')?.value || getCurrentMonthISO();
  const monthLogs = logs.filter((entry) => entry.date.startsWith(monthVal));
  const totalHrs = (monthLogs.reduce((acc, item) => acc + (item.netMinutes || 0), 0) / 60).toFixed(1);
  const otHrs = (monthLogs.reduce((acc, item) => acc + (item.overtimeMinutes || 0), 0) / 60).toFixed(1);
  const expTotal = monthLogs.reduce((acc, item) => acc + (item.expense || 0), 0);

  const summary = [
    `Rekap RYNEX (${monthVal})`,
    `Total Jam Bersih: ${totalHrs} jam`,
    `Akumulasi Lembur: +${otHrs} jam`,
    `Total Reimburse: Rp ${expTotal.toLocaleString('id-ID')}`
  ].join('\n');

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(summary).then(
      () => showToast('Rekap berhasil disalin'),
      () => showToast('Gagal menyalin rekap')
    );
  } else {
    showToast('Clipboard tidak didukung');
  }
}

/**
 * Merender daftar riwayat log kerja di tab Rekap.
 * @returns {void}
 */
function renderHistory() {
  const query = (inputById('searchInput')?.value || '').trim().toLowerCase();
  const filtered = logs.filter((item) => {
    if (historyFilter === 'PHOTO' && (!item.photos || item.photos.length === 0)) return false;
    if (historyFilter !== 'ALL' && historyFilter !== 'PHOTO' && item.status !== historyFilter) return false;
    if (!query) return true;
    const prettyDate = formatDashMonthDate(item.date).toLowerCase();
    const hay = `${item.date} ${prettyDate} ${item.status} ${item.location} ${item.note} ${(item.tags || []).join(' ')}`.toLowerCase();
    return hay.includes(query);
  });

  const badgeEl = byId('historyTotalBadge');
  if (badgeEl) badgeEl.textContent = `${filtered.length} Log`;

  const listEl = byId('historyList');
  if (!listEl) return;
  listEl.innerHTML = '';

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div class="card-modern rounded-3xl p-6 text-center anim-pop">
        <p class="text-xs font-extrabold text-strong">Belum ada catatan log yang cocok</p>
        <p class="text-[11px] text-muted mt-1">Catat log baru melalui tab Beranda di tengah.</p>
      </div>`;
    return;
  }

  filtered.forEach((item) => {
    const dateLabel = formatDashMonthDate(item.date);
    const hrs = (item.netMinutes / 60).toFixed(1);

    const card = document.createElement('div');
    card.className = 'card-modern rounded-2xl p-3.5 space-y-2 anim-pop';

    const top = document.createElement('div');
    top.className = 'flex items-start justify-between gap-2';

    const left = document.createElement('div');
    const title = document.createElement('p');
    title.className = 'text-xs font-extrabold text-strong tabular-nums';
    title.textContent = dateLabel;

    const sub = document.createElement('p');
    sub.className = 'text-[11px] text-muted mt-0.5 tabular-nums';
    const timeText = item.status === 'Izin' || item.status === 'Sakit'
      ? '0.0 jam'
      : `${item.startTime} – ${item.endTime} (${hrs}j)`;
    sub.textContent = `${timeText}${item.location ? ` · ${item.location}` : ''}`;

    left.appendChild(title);
    left.appendChild(sub);

    const pill = document.createElement('span');
    pill.className = 'count-chip text-[10px] font-extrabold px-2.5 py-0.5 rounded-full';
    pill.textContent = item.status;

    top.appendChild(left);
    top.appendChild(pill);
    card.appendChild(top);

    if (item.note) {
      const noteP = document.createElement('p');
      noteP.className = 'sub-box text-xs text-main whitespace-pre-line p-2.5 rounded-xl';
      noteP.textContent = item.note;
      card.appendChild(noteP);
    }

    if (item.photos && item.photos.length > 0) {
      const row = document.createElement('div');
      row.className = 'flex gap-2 overflow-x-auto no-scrollbar';
      item.photos.forEach((p) => {
        const img = document.createElement('img');
        img.src = p.dataUrl;
        img.alt = dateLabel;
        img.className = 'w-14 h-14 rounded-lg object-cover border border-hairline shrink-0 cursor-pointer';
        img.addEventListener('click', () => openPhotoModal(p.dataUrl, `${dateLabel} · ${item.status}`));
        row.appendChild(img);
      });
      card.appendChild(row);
    }

    const bottom = document.createElement('div');
    bottom.className = 'flex items-center justify-between pt-1.5 border-t border-hairline text-[11px]';

    const info = document.createElement('span');
    info.className = 'text-muted font-semibold tabular-nums';
    info.textContent = item.expense > 0
      ? `Rp ${item.expense.toLocaleString('id-ID')}`
      : `${(item.photos || []).length} foto`;

    const actions = document.createElement('div');
    actions.className = 'flex items-center gap-3';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.textContent = 'Edit';
    editBtn.className = 'text-accent-cyan text-xs font-extrabold';
    editBtn.style.background = 'transparent';
    editBtn.style.border = 'none';
    editBtn.style.padding = '0';
    editBtn.addEventListener('click', () => editLog(item.id));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.textContent = 'Hapus';
    delBtn.className = 'text-accent-rose text-xs font-extrabold';
    delBtn.style.background = 'transparent';
    delBtn.style.border = 'none';
    delBtn.style.padding = '0';
    delBtn.addEventListener('click', () => deleteLog(item.id));

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    bottom.appendChild(info);
    bottom.appendChild(actions);
    card.appendChild(bottom);

    listEl.appendChild(card);
  });
}

// ==================== TAB MEMO ====================

/**
 * Menyimpan memo baru atau mengedit memo yang ada.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function saveMemo(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  const editId = inputById('memoEditingId')?.value || '';
  const title = (inputById('memoTitleInput')?.value || '').trim();
  const body = (inputById('memoBodyInput')?.value || '').trim();

  if (!title && !body) {
    showToast('Isi judul atau catatan memo dulu');
    return;
  }

  /** @type {MemoEntry} */
  const item = {
    id: editId || String(Date.now()),
    title: title || 'Memo Tanpa Judul',
    body,
    updatedAt: new Date().toISOString()
  };

  if (editId) {
    const idx = memos.findIndex((m) => m.id === editId);
    if (idx !== -1) memos[idx] = item;
    showToast('Memo diperbarui');
  } else {
    memos.unshift(item);
    showToast('Memo tersimpan');
  }

  localStorage.setItem(MEMOS_KEY, JSON.stringify(memos));
  resetMemoForm();
  renderMemos();
}

/**
 * Mereset input form memo.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function resetMemoForm(btnEl) {
  if (btnEl) triggerGlowAnim(btnEl, 'anim-glow');
  const editEl = inputById('memoEditingId');
  const titleEl = inputById('memoTitleInput');
  const bodyEl = inputById('memoBodyInput');
  const btnElSave = byId('memoSaveBtn');

  if (editEl) editEl.value = '';
  if (titleEl) titleEl.value = '';
  if (bodyEl) bodyEl.value = '';
  if (btnElSave) btnElSave.textContent = 'Simpan Memo';
}

/**
 * Memuat memo ke form untuk diedit.
 * @param {string} id
 * @returns {void}
 */
function editMemo(id) {
  const target = memos.find((m) => m.id === id);
  if (!target) return;

  const editEl = inputById('memoEditingId');
  const titleEl = inputById('memoTitleInput');
  const bodyEl = inputById('memoBodyInput');
  const btnEl = byId('memoSaveBtn');

  if (editEl) editEl.value = target.id;
  if (titleEl) titleEl.value = target.title;
  if (bodyEl) bodyEl.value = target.body;
  if (btnEl) btnEl.textContent = 'Simpan Perubahan';
}

/**
 * Menghapus memo berdasarkan ID.
 * @param {string} id
 * @returns {void}
 */
function deleteMemo(id) {
  if (securitySettings.confirmDelete && !window.confirm('Hapus memo ini?')) {
    return;
  }
  memos = memos.filter((m) => m.id !== id);
  localStorage.setItem(MEMOS_KEY, JSON.stringify(memos));
  renderMemos();
  showToast('Memo dihapus');
}

/**
 * Merender daftar memo di tab Memo.
 * @returns {void}
 */
function renderMemos() {
  const q = (inputById('memoSearchInput')?.value || '').trim().toLowerCase();
  const listEl = byId('memoList');
  if (!listEl) return;

  const items = memos.filter((m) => !q || `${m.title} ${m.body}`.toLowerCase().includes(q));
  listEl.innerHTML = '';

  if (items.length === 0) {
    listEl.innerHTML = `
      <div class="card-modern rounded-3xl p-6 text-center anim-pop">
        <p class="text-xs font-extrabold text-strong">Belum ada memo</p>
        <p class="text-[11px] text-muted mt-1">Tulis catatan cepat di atas untuk menyimpannya.</p>
      </div>`;
    return;
  }

  items.forEach((m) => {
    const card = document.createElement('div');
    card.className = 'card-modern rounded-2xl p-3.5 space-y-2 anim-pop';

    const head = document.createElement('div');
    head.className = 'flex items-center justify-between gap-2';

    const h3 = document.createElement('h3');
    h3.className = 'text-xs font-extrabold text-strong';
    h3.textContent = m.title;

    const btns = document.createElement('div');
    btns.className = 'flex items-center gap-3';

    const eBtn = document.createElement('button');
    eBtn.type = 'button';
    eBtn.textContent = 'Edit';
    eBtn.className = 'text-accent-cyan text-xs font-extrabold';
    eBtn.style.background = 'transparent';
    eBtn.style.border = 'none';
    eBtn.style.padding = '0';
    eBtn.addEventListener('click', () => editMemo(m.id));

    const dBtn = document.createElement('button');
    dBtn.type = 'button';
    dBtn.textContent = 'Hapus';
    dBtn.className = 'text-accent-rose text-xs font-extrabold';
    dBtn.style.background = 'transparent';
    dBtn.style.border = 'none';
    dBtn.style.padding = '0';
    dBtn.addEventListener('click', () => deleteMemo(m.id));

    btns.appendChild(eBtn);
    btns.appendChild(dBtn);
    head.appendChild(h3);
    head.appendChild(btns);
    card.appendChild(head);

    if (m.body) {
      const p = document.createElement('p');
      p.className = 'text-xs text-main whitespace-pre-line leading-relaxed';
      p.textContent = m.body;
      card.appendChild(p);
    }

    listEl.appendChild(card);
  });
}

// ==================== TAB WAWASAN ====================

/**
 * Merender wawasan, lokasi teraktif, ringkasan 7 hari, dan rekomendasi.
 * @returns {void}
 */
function renderInsights() {
  const rateEl = byId('insightAttendanceRate');
  const subEl = byId('insightAttendanceSub');
  const maxOtEl = byId('insightMaxOvertime');
  const maxOtDateEl = byId('insightMaxOvertimeDate');
  const topLocEl = byId('insightTopLocation');
  const weeklyEl = byId('insightWeeklySummary');
  const recListEl = byId('insightRecommendations');

  const totalCount = logs.length;
  const hadirCount = logs.filter((i) => i.status === 'Hadir' || i.status === 'Lembur').length;
  const rate = totalCount > 0 ? Math.round((hadirCount / totalCount) * 100) : 0;

  if (rateEl) rateEl.textContent = `${rate}%`;
  if (subEl) subEl.textContent = `${hadirCount} dari ${totalCount} log`;

  /** @type {WorkLogEntry | null} */
  let maxEntry = null;
  logs.forEach((item) => {
    if ((item.overtimeMinutes || 0) > (maxEntry?.overtimeMinutes || 0)) {
      maxEntry = item;
    }
  });

  if (maxOtEl) {
    maxOtEl.textContent = maxEntry ? `${(maxEntry.overtimeMinutes / 60).toFixed(1)} j` : '0.0 j';
  }
  if (maxOtDateEl) {
    maxOtDateEl.textContent = maxEntry ? `Pada ${formatDashMonthDate(maxEntry.date)}` : 'Belum ada lembur';
  }

  /** @type {Record<string, number>} */
  const locCounts = {};
  logs.forEach((item) => {
    const loc = (item.location || '').trim();
    if (loc) locCounts[loc] = (locCounts[loc] || 0) + 1;
  });
  const topLocEntry = Object.entries(locCounts).sort((a, b) => b[1] - a[1])[0];
  if (topLocEl) {
    topLocEl.textContent = topLocEntry
      ? `Lokasi utama: ${topLocEntry[0]} (${topLocEntry[1]}x)`
      : 'Lokasi utama: Belum tercatat';
  }

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const cutoffIso = sevenDaysAgo.toISOString().slice(0, 10);
  const recent7Min = logs
    .filter((item) => item.date >= cutoffIso)
    .reduce((acc, item) => acc + (item.netMinutes || 0), 0);
  if (weeklyEl) {
    weeklyEl.textContent = `Akumulasi 7 hari terakhir: ${(recent7Min / 60).toFixed(1)} jam`;
  }

  const missingNoteCount = logs.filter((i) => (i.status === 'Hadir' || i.status === 'Lembur') && !i.note).length;
  const missingPhotoCount = logs.filter((i) => (i.status === 'Hadir' || i.status === 'Lembur') && (!i.photos || i.photos.length === 0)).length;

  /** @type {string[]} */
  const recs = [];
  if (totalCount === 0) {
    recs.push('Mulai catat log harian di tab Beranda agar wawasan kehadiran dan lembur muncul otomatis.');
  } else {
    recs.push(
      missingNoteCount > 0
        ? `Ada ${missingNoteCount} log kerja tanpa catatan. Lengkapi catatan agar rekap bulanan lebih jelas.`
        : 'Seluruh log kerja sudah memiliki catatan pekerjaan yang baik.'
    );
    recs.push(
      missingPhotoCount > 0
        ? `Ada ${missingPhotoCount} log kerja belum berfoto. Tambahkan foto di tab Rekap bila diperlukan sebagai bukti.`
        : 'Bukti foto sudah terpasang pada log kerja aktif.'
    );
    recs.push(
      notifSettings.dailyEnabled
        ? `Pengingat harian aktif pada pukul ${notifSettings.remindTime}.`
        : 'Buka ikon pengaturan di tab Saya untuk mengaktifkan pengingat harian.'
    );
  }

  if (recListEl) {
    recListEl.innerHTML = recs.map((text) => `
      <div class="sub-box p-3 rounded-2xl text-xs text-main leading-relaxed">
        ${text}
      </div>
    `).join('');
  }
}

// ==================== ASISTEN CHAT RYAN (WA STYLE) ====================

/**
 * Membuka layar percakapan RYAN bergaya WhatsApp.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function openRyanChat(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  const modal = byId('ryanChatModal');
  if (modal) modal.classList.remove('hidden');
  renderRyanMessages();
  window.setTimeout(() => {
    inputById('ryanChatInput')?.focus();
  }, 60);
}

/**
 * Menutup layar percakapan RYAN.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function closeRyanChat(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  const modal = byId('ryanChatModal');
  if (modal) modal.classList.add('hidden');
}

/**
 * Mereset percakapan RYAN ke sapaan awal.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function resetRyanChat(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  ryanMessages = [
    {
      sender: 'in',
      text: GREETING_TEXT,
      time: getClockTime()
    }
  ];
  renderRyanMessages();
}

/**
 * Merender bubble chat ala WhatsApp untuk RYAN.
 * @returns {void}
 */
function renderRyanMessages() {
  const wrap = byId('ryanChatMessages');
  if (!wrap) return;

  wrap.innerHTML = '';
  ryanMessages.forEach((msg) => {
    const row = document.createElement('div');
    row.className = `flex ${msg.sender === 'out' ? 'justify-end' : 'justify-start'}`;

    const bubble = document.createElement('div');
    bubble.className = `${msg.sender === 'out' ? 'wa-bubble-out' : 'wa-bubble-in'} max-w-[82%] px-3 py-2 text-xs leading-relaxed anim-pop`;

    const textEl = document.createElement('p');
    textEl.className = 'whitespace-pre-line';
    textEl.textContent = msg.text;

    const timeEl = document.createElement('span');
    timeEl.className = 'block text-[10px] text-muted mt-1 text-right tabular-nums';
    timeEl.textContent = msg.time;

    bubble.appendChild(textEl);
    bubble.appendChild(timeEl);
    row.appendChild(bubble);
    wrap.appendChild(row);
  });

  wrap.scrollTop = wrap.scrollHeight;
}

/**
 * Menghasilkan jawaban RYAN khusus seputar aplikasi RYNEX; menolak topik di luar aplikasi.
 * @param {string} rawQuestion
 * @returns {string}
 */
function generateRyanReply(rawQuestion) {
  const q = rawQuestion.toLowerCase().trim();

  const outOfAppKeywords = [
    'resep', 'masak', 'nasi goreng', 'film', 'drakor', 'lagu', 'artis', 'bola', 'sepakbola',
    'cuaca', 'suhu hari ini', 'berita', 'politik', 'presiden', 'saham', 'bitcoin', 'crypto',
    'kripto', 'zodiak', 'ramalan', 'pr matematika', 'sejarah dunia', 'lokasi wisata', 'hotel',
    'tiket pesawat', 'pacar', 'cinta', 'game', 'pubg', 'mobile legends', 'roblox'
  ];

  const appKeywords = [
    'rynex', 'ryan', 'tab', 'memo', 'rekap', 'beranda', 'wawasan', 'saya', 'log', 'absensi',
    'lembur', 'jam kerja', 'istirahat', 'isi hari biasa', 'salin log', 'lokasi', 'gps', 'tag',
    'catatan', 'biaya', 'reimburse', 'foto', 'galeri', 'watermark', 'riwayat', 'filter', 'cari',
    'pengaturan', 'profil', 'pin', 'keamanan', 'security', 'notifikasi', 'pengingat', 'backup',
    'json', 'csv', 'pulihkan', 'hapus', 'mode gelap', 'mode terang', 'tema', 'tanggal',
    'saweria', 'dana', 'qr', 'kode qr', 'bukti', 'transaksi'
  ];

  if (outOfAppKeywords.some((k) => q.includes(k))) {
    return FORBIDDEN_REPLY;
  }

  if (!appKeywords.some((k) => q.includes(k))) {
    return FORBIDDEN_REPLY;
  }

  if (q.includes('saweria') || q.includes('dana') || q.includes('qr') || q.includes('bukti')) {
    return 'Di tab Saya tersedia fitur Saweria & Apresiasi Sukarela. Ketuk "Buka QR" untuk melihat kode QR, tekan "Simpan" untuk menyimpannya, lalu ketuk "KIRIM FOTO" untuk membuka formulir bukti transaksi.';
  }
  if (q.includes('isi hari biasa')) {
    return 'Tombol "Isi Hari Biasa" di tab Beranda mengisi tanggal hari ini, lokasi bawaan/terakhir, status Hadir, serta jam kerja reguler—tanpa mengisi Tag, Catatan, dan Biaya/Reimburse.';
  }
  if (q.includes('lembur') || q.includes('jam kerja') || q.includes('istirahat')) {
    return 'Durasi kerja bersih dihitung dari selisih jam masuk dan jam pulang dikurangi menit istirahat. Status Izin dan Sakit bernilai 0j 00m, sedangkan kelebihan jam normal atau status Lembur dihitung sebagai lembur.';
  }
  if (q.includes('foto') || q.includes('galeri') || q.includes('watermark')) {
    return 'Bukti foto ada di tab Rekap melalui tombol "galeri/tambahkan foto" dengan opsi Watermark Waktu, lalu bisa dilihat seluruhnya pada bagian Semua Foto Bukti Tersimpan.';
  }
  if (q.includes('mode gelap') || q.includes('mode terang') || q.includes('tema') || q.includes('pin') || q.includes('hapus')) {
    return 'Buka tab Saya lalu ketuk ikon pengaturan di kanan atas untuk mengakses Mode Gelap/Terang, Profil, Security (PIN & Kunci Sekarang), Notifikasi, Backup/CSV, serta Hapus Semua Data.';
  }
  if (q.includes('tab') || q.includes('memo') || q.includes('rekap') || q.includes('beranda') || q.includes('wawasan') || q.includes('saya')) {
    return 'RYNEX memiliki 5 tab: Memo (catatan cepat), Rekap (rekap bulanan, bukti foto, dan riwayat log), Beranda di tengah (input harian utama), Wawasan (analisis kehadiran & lembur), serta Saya (RYAN, Saweria QR & ikon pengaturan).';
  }

  return 'Saya siap membantu seputar fitur, pengisian log, rekap bulanan, bukti foto, wawasan, Saweria QR, serta pengaturan di aplikasi RYNEX.';
}

/**
 * Mengirim pesan pada layar chat RYAN.
 * @param {Event} event
 * @returns {void}
 */
function sendRyanMessage(event) {
  event.preventDefault();
  const input = inputById('ryanChatInput');
  if (!(input instanceof HTMLInputElement)) return;

  const text = input.value.trim();
  if (!text) return;

  ryanMessages.push({
    sender: 'out',
    text,
    time: getClockTime()
  });

  const replyText = generateRyanReply(text);
  ryanMessages.push({
    sender: 'in',
    text: replyText,
    time: getClockTime()
  });

  input.value = '';
  renderRyanMessages();
}

// ==================== TAB SAYA: IKON PENGATURAN & FITUR TERGABUNG ====================

/**
 * Membuka atau menutup seluruh fitur pengaturan di dalam tab Saya saat ikon pengaturan diklik.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function toggleSettingsDrawer(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  settingsDrawerOpen = !settingsDrawerOpen;
  const drawer = byId('settingsDrawer');
  const trigger = byId('openSettingsGearBtn');
  if (drawer) drawer.classList.toggle('hidden', !settingsDrawerOpen);
  if (trigger) trigger.classList.toggle('is-open', settingsDrawerOpen);
}

/**
 * Mengisi input pengaturan di tab Saya dari state tersimpan.
 * @returns {void}
 */
function hydrateSettingsInputs() {
  const titleEl = byId('sayaGreetingTitle');
  const subEl = byId('sayaGreetingSub');
  if (titleEl) {
    titleEl.textContent = profileSettings.name ? profileSettings.name : 'Akun & Pengaturan';
  }
  if (subEl) {
    subEl.textContent = profileSettings.role
      ? `${profileSettings.role} · Ketuk ikon pengaturan`
      : 'Ketuk ikon pengaturan untuk membuka menu pengaturan';
  }

  const nameEl = inputById('profileName');
  const roleEl = inputById('profileRole');
  const locEl = inputById('profileDefaultLocation');
  const pinEnEl = inputById('securityPinEnabled');
  const pinCodeEl = inputById('securityPinCode');
  const confDelEl = inputById('securityConfirmDelete');
  const notifEnEl = inputById('notifDailyEnabled');
  const notifTimeEl = inputById('notifRemindTime');
  const normHrsEl = inputById('notifNormalHours');
  const permEl = byId('notifPermissionStatus');

  if (nameEl) nameEl.value = profileSettings.name || '';
  if (roleEl) roleEl.value = profileSettings.role || '';
  if (locEl) locEl.value = profileSettings.defaultLocation || '';

  if (pinEnEl instanceof HTMLInputElement) pinEnEl.checked = Boolean(securitySettings.pinEnabled);
  if (pinCodeEl) pinCodeEl.value = securitySettings.pinCode || '';
  if (confDelEl instanceof HTMLInputElement) confDelEl.checked = securitySettings.confirmDelete !== false;

  if (notifEnEl instanceof HTMLInputElement) notifEnEl.checked = Boolean(notifSettings.dailyEnabled);
  if (notifTimeEl) notifTimeEl.value = notifSettings.remindTime || '17:05';
  if (normHrsEl) normHrsEl.value = String(notifSettings.normalHours || 8);

  if (permEl) {
    if (!('Notification' in window)) {
      permEl.textContent = 'Status izin perangkat: Notifikasi browser tidak didukung';
    } else {
      permEl.textContent = `Status izin perangkat: ${Notification.permission}`;
    }
  }
}

/**
 * Menyimpan pengaturan profil pengguna.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function saveProfileSettings(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  profileSettings = {
    name: (inputById('profileName')?.value || '').trim(),
    role: (inputById('profileRole')?.value || '').trim(),
    defaultLocation: (inputById('profileDefaultLocation')?.value || '').trim()
  };
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profileSettings));
  hydrateSettingsInputs();
  showToast('Profil setting tersimpan');
}

/**
 * Menyimpan pengaturan keamanan PIN dan konfirmasi hapus data.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function saveSecuritySettings(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  const pinEnInput = inputById('securityPinEnabled');
  const confDelInput = inputById('securityConfirmDelete');
  const pinEnabled = pinEnInput instanceof HTMLInputElement ? pinEnInput.checked : false;
  const pinCode = (inputById('securityPinCode')?.value || '').trim();
  const confirmDelete = confDelInput instanceof HTMLInputElement ? confDelInput.checked : true;

  if (pinEnabled && pinCode.length < 4) {
    showToast('Masukkan minimal 4 digit PIN');
    return;
  }

  securitySettings = {
    pinEnabled,
    pinCode,
    confirmDelete
  };
  localStorage.setItem(SECURITY_KEY, JSON.stringify(securitySettings));
  showToast('Security setting tersimpan');
}

/**
 * Menyimpan pengaturan notifikasi dan memeriksa izin notifikasi perangkat.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function saveNotificationSettings(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  const notifEnInput = inputById('notifDailyEnabled');
  const dailyEnabled = notifEnInput instanceof HTMLInputElement ? notifEnInput.checked : false;
  const remindTime = inputById('notifRemindTime')?.value || '17:05';
  const normalHours = Math.max(1, Math.min(16, parseInt(inputById('notifNormalHours')?.value || '8', 10) || 8));

  notifSettings = {
    dailyEnabled,
    remindTime,
    normalHours
  };
  localStorage.setItem(NOTIF_KEY, JSON.stringify(notifSettings));
  calculateDuration();

  if (dailyEnabled && 'Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().then(() => hydrateSettingsInputs());
  } else {
    hydrateSettingsInputs();
  }

  showToast('Pengaturan notifikasi tersimpan');
}

/**
 * Mengunduh backup JSON seluruh data RYNEX.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function exportBackupJson(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  const payload = {
    app: 'RYNEX',
    exportedAt: new Date().toISOString(),
    logs,
    memos,
    profileSettings,
    securitySettings,
    notifSettings,
    theme: currentTheme
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rynex-backup-${getTodayISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Backup JSON diunduh');
}

/**
 * Mengunduh data log kerja dalam format CSV.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function exportLogsCsv(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  const headers = ['Tanggal', 'Status', 'Lokasi', 'Masuk', 'Pulang', 'Istirahat_Mnt', 'Durasi_Jam', 'Lembur_Jam', 'Biaya_Rp', 'Catatan'];
  const rows = logs.map((l) => [
    formatDashMonthDate(l.date),
    l.status,
    `"${(l.location || '').replace(/"/g, '""')}"`,
    l.startTime,
    l.endTime,
    l.breakMinutes,
    (l.netMinutes / 60).toFixed(1),
    (l.overtimeMinutes / 60).toFixed(1),
    l.expense || 0,
    `"${(l.note || '').replace(/"/g, '""')}"`
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rynex-log-${getTodayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('File CSV diunduh');
}

/**
 * Memulihkan data dari file backup JSON.
 * @param {Event} event
 * @returns {void}
 */
function importBackupJson(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  const file = target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const raw = typeof e.target?.result === 'string' ? e.target.result : '';
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.logs)) {
        showToast('Format backup JSON tidak valid');
        return;
      }

      logs = parsed.logs;
      memos = Array.isArray(parsed.memos) ? parsed.memos : [];
      if (parsed.profileSettings) profileSettings = { ...profileSettings, ...parsed.profileSettings };
      if (parsed.securitySettings) securitySettings = { ...securitySettings, ...parsed.securitySettings };
      if (parsed.notifSettings) notifSettings = { ...notifSettings, ...parsed.notifSettings };
      if (parsed.theme === 'light' || parsed.theme === 'dark') {
        setThemeMode(parsed.theme);
      }

      localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
      localStorage.setItem(MEMOS_KEY, JSON.stringify(memos));
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profileSettings));
      localStorage.setItem(SECURITY_KEY, JSON.stringify(securitySettings));
      localStorage.setItem(NOTIF_KEY, JSON.stringify(notifSettings));

      hydrateSettingsInputs();
      updateAllViews();
      showToast('Data berhasil dipulihkan');
    } catch {
      showToast('Gagal membaca file backup');
    }
  };
  reader.readAsText(file);
  target.value = '';
}

/**
 * Menghapus seluruh data aplikasi RYNEX di browser.
 * @param {HTMLElement} [btnEl]
 * @returns {void}
 */
function deleteAllAppData(btnEl) {
  triggerGlowAnim(btnEl, 'anim-glow');
  const firstConfirm = window.confirm('Hapus SEMUA data di aplikasi RYNEX (log, foto, memo, dan pengaturan)?');
  if (!firstConfirm) return;

  if (securitySettings.confirmDelete) {
    const secondConfirm = window.confirm('Konfirmasi terakhir: tindakan ini tidak dapat dibatalkan. Lanjutkan hapus semua data?');
    if (!secondConfirm) return;
  }

  logs = [];
  memos = [];
  currentPhotos = [];
  profileSettings = { name: '', role: '', defaultLocation: '' };
  securitySettings = { pinEnabled: false, pinCode: '', confirmDelete: true };
  notifSettings = { dailyEnabled: false, remindTime: '17:05', normalHours: 8 };

  localStorage.removeItem(LOGS_KEY);
  localStorage.removeItem(MEMOS_KEY);
  localStorage.removeItem(PROFILE_KEY);
  localStorage.removeItem(SECURITY_KEY);
  localStorage.removeItem(NOTIF_KEY);

  hydrateSettingsInputs();
  resetForm();
  resetMemoForm();
  updateAllViews();
  showToast('Semua data RYNEX telah dihapus');
}

// ==================== LIGHTBOX & SUMMARY UPDATE ====================

/**
 * Membuka modal lightbox foto bukti dengan animasi muncul.
 * @param {string} src
 * @param {string} caption
 * @returns {void}
 */
function openPhotoModal(src, caption) {
  const imgEl = byId('modalImage');
  const capEl = byId('modalCaption');
  const modalEl = byId('photoModal');

  if (imgEl instanceof HTMLImageElement) imgEl.src = src;
  if (capEl) capEl.textContent = caption || '';
  if (modalEl) modalEl.classList.remove('hidden');
}

/**
 * Menutup modal lightbox foto bukti.
 * @param {MouseEvent} [_e]
 * @returns {void}
 */
function closePhotoModal(_e) {
  const modalEl = byId('photoModal');
  if (modalEl) modalEl.classList.add('hidden');
}

/**
 * Memperbarui seluruh tampilan statistik, rekap, riwayat, galeri, memo, dan wawasan.
 * @returns {void}
 */
function updateAllViews() {
  const currentMonth = getCurrentMonthISO();
  const monthLogs = logs.filter((entry) => entry.date.startsWith(currentMonth));

  const totalNetMin = monthLogs.reduce((acc, item) => acc + (item.netMinutes || 0), 0);
  const totalOtMin = monthLogs.reduce((acc, item) => acc + (item.overtimeMinutes || 0), 0);
  const otSessions = monthLogs.filter((item) => (item.overtimeMinutes || 0) > 0).length;
  const activeDays = monthLogs.filter((item) => item.status !== 'Izin' && item.status !== 'Sakit').length;

  const hoursEl = byId('statMonthHours');
  const daysEl = byId('statMonthDays');
  const otEl = byId('statMonthOvertime');
  const otCountEl = byId('statOvertimeCount');

  if (hoursEl) hoursEl.textContent = `${(totalNetMin / 60).toFixed(1)} j`;
  if (daysEl) daysEl.textContent = `${activeDays} hari`;
  if (otEl) otEl.textContent = `+${(totalOtMin / 60).toFixed(1)} j`;
  if (otCountEl) otCountEl.textContent = `${otSessions} sesi`;

  renderRekap();
  renderHistory();
  renderAllPhotosGallery();
  renderMemos();
  renderInsights();
}

init();
