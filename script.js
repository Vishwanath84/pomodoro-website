/**
 * PomoVault - Single Page Application Script
 * Vanilla JavaScript with localStorage persistence & Web Audio API synthesis
 */

(function () {
  'use strict';

  // --- DEFAULT CONSTANTS & LOCAL STORAGE KEYS ---
  const STORAGE_KEYS = {
    SETTINGS: 'pomodoro_settings',
    TASKS: 'pomodoro_tasks',
    HISTORY: 'pomodoro_history',
    ACCESS_LOGS: 'pomodoro_access_logs',
    SESSION_COUNT: 'pomodoro_session_count',
    NOTES: 'pomodoro_notes',
    TEMPLATES: 'pomodoro_templates',
    CATEGORIES: 'pomodoro_categories'
  };

  const DEFAULT_CATEGORIES = [
    { id: 'general', name: 'General', color: '#9ca3af' },
    { id: 'subject-1', name: 'Subject 1', color: '#3b82f6' },
    { id: 'subject-2', name: 'Subject 2', color: '#f59e0b' },
    { id: 'subject-3', name: 'Subject 3', color: '#10b981' },
    { id: 'subject-4', name: 'Subject 4', color: '#8b5cf6' },
    { id: 'subject-5', name: 'Subject 5', color: '#ec4899' },
    { id: 'subject-6', name: 'Subject 6', color: '#14b8a6' },
    { id: 'subject-7', name: 'Subject 7', color: '#f97316' },
    { id: 'subject-8', name: 'Subject 8', color: '#6366f1' },
    { id: 'subject-9', name: 'Subject 9', color: '#06b6d4' },
    { id: 'subject-10', name: 'Subject 10', color: '#f43f5e' }
  ];

  const DEFAULT_SETTINGS = {
    pomodoro: 25,
    shortBreak: 5,
    longBreak: 15,
    longBreakInterval: 4,
    autoStartBreaks: false,
    autoStartPomodoros: false,
    alarmSound: 'schoolBell',
    alarmVolume: 80,
    autoCheckTasks: false,
    checkToBottom: true,
    themeColor: '#ba4949',
    dailyGoal: 6
  };

  const MODE_COLORS = {
    pomodoro: '#ba4949',
    shortBreak: '#38858a',
    longBreak: '#397097'
  };

  // --- APPLICATION STATE ---
  let settings = loadFromStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  let tasks = loadFromStorage(STORAGE_KEYS.TASKS, []);
  let history = loadFromStorage(STORAGE_KEYS.HISTORY, []);
  let accessLogs = loadFromStorage(STORAGE_KEYS.ACCESS_LOGS, []);
  let sessionCount = loadFromStorage(STORAGE_KEYS.SESSION_COUNT, 1);
  let notes = loadFromStorage(STORAGE_KEYS.NOTES, []);
  let templates = loadFromStorage(STORAGE_KEYS.TEMPLATES, []);
  let categories = loadFromStorage(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);

  let currentMode = 'pomodoro';
  let timeLeft = settings.pomodoro * 60;
  let isRunning = false;
  let timerInterval = null;
  let editingTaskId = null;
  let selectedTaskCategoryId = 'general';
  let reportPeriod = 'week';
  let reportOffset = 0;

  // --- DOM ELEMENTS ---
  const bodyEl = document.body;
  const timerDisplayEl = document.getElementById('timer-display');
  const startBtnEl = document.getElementById('start-btn');
  const progressBarEl = document.getElementById('progress-bar');
  const sessionNumEl = document.getElementById('session-num');
  const sessionLabelEl = document.getElementById('session-label');
  const modeTabBtns = document.querySelectorAll('.mode-tabs .tab-btn');

  // Daily Goal DOM
  const ringStrokeEl = document.getElementById('daily-goal-ring-stroke');
  const ringCenterTextEl = document.getElementById('ring-center-text');
  const dailyGoalSubtextEl = document.getElementById('daily-goal-subtext');
  const celebrationMsgEl = document.getElementById('goal-celebration-msg');

  // Tasks DOM
  const tasksContainerEl = document.getElementById('tasks-container');
  const addTaskBtnEl = document.getElementById('add-task-btn');
  const taskFormCardEl = document.getElementById('task-form-card');
  const taskTitleInputEl = document.getElementById('task-title-input');
  const taskEstInputEl = document.getElementById('task-est-input');
  const taskNoteInputEl = document.getElementById('task-note-input');
  const addNoteBtnEl = document.getElementById('add-note-btn');
  const taskSaveBtnEl = document.getElementById('task-save-btn');
  const taskCancelBtnEl = document.getElementById('task-cancel-btn');
  const taskDeleteBtnEl = document.getElementById('task-delete-btn');
  const estUpBtnEl = document.getElementById('est-up-btn');
  const estDownBtnEl = document.getElementById('est-down-btn');
  const tasksOptionsBtnEl = document.getElementById('tasks-options-btn');
  const tasksMenuDropdownEl = document.getElementById('tasks-menu-dropdown');
  const clearFinishedBtnEl = document.getElementById('clear-finished-btn');
  const clearActPomosBtnEl = document.getElementById('clear-act-pomodoros-btn');
  const clearAllTasksBtnEl = document.getElementById('clear-all-tasks-btn');
  const tasksSummaryFooterEl = document.getElementById('tasks-summary-footer');
  const summaryPomoCountEl = document.getElementById('summary-pomo-count');
  const summaryFinishAtEl = document.getElementById('summary-finish-at');
  const loadTemplateSelectEl = document.getElementById('load-template-select');
  const tasksTemplateRowEl = document.getElementById('tasks-template-row');

  // Category Picker Popover DOM
  const taskCategoryPickerBtnEl = document.getElementById('task-category-picker-btn');
  const taskCategoryPickerDotEl = document.getElementById('task-category-picker-dot');
  const taskCategoryPickerLabelEl = document.getElementById('task-category-picker-label');
  const taskCategoryPopoverEl = document.getElementById('task-category-popover');

  // Navigation & Dropdown
  const notesNavBtnEl = document.getElementById('notes-nav-btn');
  const moreNavBtnEl = document.getElementById('more-nav-btn');
  const moreMenuDropdownEl = document.getElementById('more-menu-dropdown');
  const toggleFullscreenBtnEl = document.getElementById('toggle-fullscreen-btn');
  const resetDataBtnEl = document.getElementById('reset-data-btn');

  // Notes Viewer Panel DOM
  const notesPanelEl = document.getElementById('notes-panel');
  const closeNotesBtnEl = document.getElementById('close-notes-btn');
  const closeNotesFooterBtnEl = document.getElementById('close-notes-footer-btn');
  const notesViewerListEl = document.getElementById('notes-viewer-list');

  // Support / Donation Modal DOM
  const supportFooterBtnEl = document.getElementById('support-footer-btn');
  const supportModalEl = document.getElementById('support-modal');
  const closeSupportModalEl = document.getElementById('close-support-modal');
  const closeSupportFooterBtnEl = document.getElementById('close-support-footer-btn');
  const copyAddressBtnEl = document.getElementById('copy-address-btn');
  const cryptoAddressTextEl = document.getElementById('crypto-address-text');

  // Report Modal DOM
  const reportBtnEl = document.getElementById('report-btn');
  const reportModalEl = document.getElementById('report-modal');
  const closeReportModalEl = document.getElementById('close-report-modal');
  const reportTabBtns = document.querySelectorAll('.report-tab');
  const reportTabContents = document.querySelectorAll('.report-content-tab');
  const statHoursEl = document.getElementById('stat-hours');
  const statDaysEl = document.getElementById('stat-days');
  const statStreakEl = document.getElementById('stat-streak');
  const focusChartCanvas = document.getElementById('focus-chart');
  const prevWeekBtnEl = document.getElementById('prev-week-btn');
  const nextWeekBtnEl = document.getElementById('next-week-btn');
  const dateRangeTextEl = document.getElementById('date-range-text');
  const detailTableBodyEl = document.getElementById('detail-table-body');
  const detailEmptyMsgEl = document.getElementById('detail-empty-msg');
  const subjectFocusListEl = document.getElementById('subject-focus-list');
  const streakHeatmapContainerEl = document.getElementById('streak-heatmap-container');

  // Settings Modal DOM
  const settingBtnEl = document.getElementById('setting-btn');
  const settingsModalEl = document.getElementById('settings-modal');
  const closeSettingsModalEl = document.getElementById('close-settings-modal');
  const saveSettingsBtnEl = document.getElementById('save-settings-btn');
  const settingPomoTimeEl = document.getElementById('setting-pomo-time');
  const settingShortTimeEl = document.getElementById('setting-short-time');
  const settingLongTimeEl = document.getElementById('setting-long-time');
  const settingAutoBreaksEl = document.getElementById('setting-auto-breaks');
  const settingAutoPomosEl = document.getElementById('setting-auto-pomos');
  const settingLongIntervalEl = document.getElementById('setting-long-interval');
  const settingDailyGoalEl = document.getElementById('setting-daily-goal');
  const settingAutoCheckTasksEl = document.getElementById('setting-auto-check-tasks');
  const settingCheckToBottomEl = document.getElementById('setting-check-to-bottom');
  const settingAlarmSoundEl = document.getElementById('setting-alarm-sound');
  const settingAlarmVolumeEl = document.getElementById('setting-alarm-volume');
  const testSoundBtnEl = document.getElementById('test-sound-btn');
  const volumeValDisplayEl = document.getElementById('volume-val-display');
  const themeSwatchBtns = document.querySelectorAll('.theme-swatch-btn');
  const categoriesSettingsGridEl = document.getElementById('categories-settings-grid');
  const templateNameInputEl = document.getElementById('template-name-input');
  const templateTasksRowsEl = document.getElementById('template-tasks-rows');
  const addTemplateRowBtnEl = document.getElementById('add-template-row-btn');
  const saveTemplateBtnEl = document.getElementById('save-template-btn');
  const existingTemplatesListEl = document.getElementById('existing-templates-list');
  const exportDataBtnEl = document.getElementById('export-data-btn');
  const importDataBtnEl = document.getElementById('import-data-btn');
  const importFileInputEl = document.getElementById('import-file-input');
  const resetAllDataBtnEl = document.getElementById('reset-all-data-btn');

  // --- AUDIO SYNTHESIZER (Web Audio API) ---
  let audioCtx = null;

  function getAudioContext() {
    if (!audioCtx) {
      const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
      if (AudioCtxClass) {
        audioCtx = new AudioCtxClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  // Global listener to unlock AudioContext on user interaction
  function unlockAudioContext() {
    getAudioContext();
    if (audioCtx && audioCtx.state === 'running') {
      document.removeEventListener('click', unlockAudioContext);
      document.removeEventListener('keydown', unlockAudioContext);
      document.removeEventListener('touchstart', unlockAudioContext);
    }
  }
  document.addEventListener('click', unlockAudioContext);
  document.addEventListener('keydown', unlockAudioContext);
  document.addEventListener('touchstart', unlockAudioContext);

  // Realistic mechanical mouse click sound
  function playClickSound() {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1400, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.02);

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.025);
    } catch (e) {
      console.warn('Audio click error:', e);
    }
  }

  function playAlarmSound(overrideSound, overrideVolume) {
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const volSetting = overrideVolume !== undefined ? overrideVolume : (settings.alarmVolume !== undefined ? settings.alarmVolume : 80);
      const volumeRatio = volSetting / 100;
      if (volumeRatio <= 0) return;

      const soundType = overrideSound || settings.alarmSound || 'schoolBell';
      const now = ctx.currentTime;

      if (soundType === 'schoolBell') {
        const duration = 2.5;

        // Tremolo LFO for rapid clapper strikes (18 Hz)
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.type = 'square';
        lfo.frequency.setValueAtTime(18, now);
        lfoGain.gain.setValueAtTime(0.35, now);

        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.6 * volumeRatio, now);
        masterGain.gain.setValueAtTime(0.6 * volumeRatio, now + duration - 0.4);
        masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        lfo.connect(lfoGain);
        lfoGain.connect(masterGain.gain);

        // School Bell metallic ringing harmonic frequencies
        const frequencies = [987.77, 1975.53, 2963.30, 3951.07];
        frequencies.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const oscGain = ctx.createGain();

          osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, now);

          const gainVal = 0.25 / (idx + 1);
          oscGain.gain.setValueAtTime(gainVal, now);

          osc.connect(oscGain);
          oscGain.connect(masterGain);

          osc.start(now);
          osc.stop(now + duration);
        });

        lfo.start(now);
        lfo.stop(now + duration);

        masterGain.connect(ctx.destination);

      } else if (soundType === 'kitchen') {
        for (let i = 0; i < 4; i++) {
          const startTime = now + i * 0.22;
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();

          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(880, startTime);
          osc2.type = 'triangle';
          osc2.frequency.setValueAtTime(1760, startTime);

          gain.gain.setValueAtTime(0.4 * volumeRatio, startTime);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.18);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(ctx.destination);

          osc1.start(startTime);
          osc2.start(startTime);
          osc1.stop(startTime + 0.18);
          osc2.stop(startTime + 0.18);
        }

      } else if (soundType === 'bell') {
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, idx) => {
          const startTime = now + idx * 0.18;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, startTime);
          gain.gain.setValueAtTime(0.4 * volumeRatio, startTime);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.7);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(startTime);
          osc.stop(startTime + 0.7);
        });

      } else if (soundType === 'chime') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(659.25, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.5);
        gain.gain.setValueAtTime(0.5 * volumeRatio, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.9);

      } else if (soundType === 'bird') {
        for (let i = 0; i < 3; i++) {
          const startTime = now + i * 0.22;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1600, startTime);
          osc.frequency.linearRampToValueAtTime(3400, startTime + 0.12);
          gain.gain.setValueAtTime(0.35 * volumeRatio, startTime);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.14);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(startTime);
          osc.stop(startTime + 0.14);
        }
      }
    } catch (e) {
      console.warn('Alarm sound error:', e);
    }
  }

  // --- INITIALIZATION ---
  function init() {
    trackAccessLog();
    applyTheme(settings.themeColor || MODE_COLORS[currentMode]);
    updateTimerDisplay();
    updateSessionUI();
    updateDailyGoalUI();
    renderCategoryPopover();
    populateLoadTemplateDropdown();
    renderTasks();
    populateSettingsInputs();
    setupEventListeners();
  }

  // --- LOCAL STORAGE HELPERS ---
  function loadFromStorage(key, defaultValue) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
      console.error(`Error reading ${key} from localStorage`, e);
      return defaultValue;
    }
  }

  function saveToStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error(`Error saving ${key} to localStorage`, e);
    }
  }

  function trackAccessLog() {
    const today = new Date().toISOString().split('T')[0];
    if (!accessLogs.includes(today)) {
      accessLogs.push(today);
      saveToStorage(STORAGE_KEYS.ACCESS_LOGS, accessLogs);
    }
  }

  // --- CATEGORIES HELPERS ---
  function getCategoryById(catId) {
    return categories.find(c => c.id === catId) || categories[0] || DEFAULT_CATEGORIES[0];
  }

  function updateCategoryPickerUI(catId) {
    selectedTaskCategoryId = catId || 'general';
    const cat = getCategoryById(selectedTaskCategoryId);
    taskCategoryPickerDotEl.style.backgroundColor = cat.color;
    taskCategoryPickerLabelEl.textContent = `Category: ${cat.name}`;
  }

  function renderCategoryPopover() {
    if (!taskCategoryPopoverEl) return;
    taskCategoryPopoverEl.innerHTML = '';
    categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'category-popover-item';
      btn.innerHTML = `<span class="category-dot" style="background-color: ${cat.color}"></span><span>${escapeHTML(cat.name)}</span>`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        updateCategoryPickerUI(cat.id);
        taskCategoryPopoverEl.classList.add('hidden');
      });
      taskCategoryPopoverEl.appendChild(btn);
    });
  }

  // --- THEME & UI UPDATES ---
  function applyTheme(colorHex) {
    bodyEl.style.setProperty('--bg-current', colorHex);
    startBtnEl.style.color = colorHex;
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  function updateTimerDisplay() {
    const formatted = formatTime(timeLeft);
    timerDisplayEl.textContent = formatted;

    const activeTask = getActiveTask();
    let statusText = 'PomoVault';
    if (currentMode === 'shortBreak' || currentMode === 'longBreak') {
      statusText = 'Time for a break!';
    } else if (activeTask) {
      statusText = activeTask.title;
    } else {
      statusText = 'PomoVault';
    }
    document.title = `${formatted} - ${statusText}`;

    const totalSecs = settings[currentMode] * 60;
    const progressPct = ((totalSecs - timeLeft) / totalSecs) * 100;
    progressBarEl.style.width = `${Math.min(100, Math.max(0, progressPct))}%`;
  }

  function updateSessionUI() {
    sessionNumEl.textContent = `#${sessionCount}`;
    const activeTask = getActiveTask();
    if (currentMode === 'pomodoro') {
      sessionLabelEl.textContent = activeTask ? activeTask.title : 'Time to focus!';
    } else {
      sessionLabelEl.textContent = 'Time for a break!';
    }
  }

  // --- DAILY GOAL LOGIC ---
  function getTodayCompletedPomodorosCount() {
    const todayStr = new Date().toISOString().split('T')[0];
    return history.filter(item => item.date === todayStr && item.type === 'pomodoro').length;
  }

  function updateDailyGoalUI() {
    const completedToday = getTodayCompletedPomodorosCount();
    const goal = settings.dailyGoal || 6;

    ringCenterTextEl.textContent = completedToday;
    dailyGoalSubtextEl.textContent = `${completedToday} of ${goal} pomodoros today`;

    const circumference = 263.89;
    const pct = Math.min(1, completedToday / goal);
    const offset = circumference * (1 - pct);
    ringStrokeEl.style.strokeDashoffset = offset;

    if (completedToday >= goal && goal > 0) {
      celebrationMsgEl.classList.remove('hidden');
    } else {
      celebrationMsgEl.classList.add('hidden');
    }
  }

  function getActiveTask() {
    return tasks.find(t => t.active);
  }

  // --- TIMER CONTROLS & LOGIC ---
  function startTimer() {
    if (isRunning) return;
    playClickSound();

    isRunning = true;
    startBtnEl.textContent = 'PAUSE';
    startBtnEl.classList.add('pressed');

    timerInterval = setInterval(() => {
      if (timeLeft > 0) {
        timeLeft--;
        updateTimerDisplay();
      } else {
        onTimerComplete();
      }
    }, 1000);
  }

  function pauseTimer() {
    if (!isRunning) return;
    playClickSound();
    isRunning = false;
    clearInterval(timerInterval);
    timerInterval = null;
    startBtnEl.textContent = 'START';
    startBtnEl.classList.remove('pressed');
  }

  function toggleTimer() {
    if (isRunning) {
      pauseTimer();
    } else {
      startTimer();
    }
  }

  function switchMode(newMode) {
    if (currentMode === newMode && isRunning) return;
    
    pauseTimer();
    currentMode = newMode;
    timeLeft = (settings[currentMode] || 25) * 60;

    modeTabBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === currentMode);
    });

    const themeColor = MODE_COLORS[currentMode] || settings.themeColor;
    applyTheme(themeColor);

    updateTimerDisplay();
    updateSessionUI();
  }

  function onTimerComplete() {
    pauseTimer();
    playAlarmSound();

    const todayStr = new Date().toISOString().split('T')[0];
    const nowTimeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (currentMode === 'pomodoro') {
      const activeTask = getActiveTask();
      const activeCategoryId = activeTask ? (activeTask.categoryId || 'general') : 'general';

      const logItem = {
        id: Date.now().toString(),
        date: todayStr,
        time: nowTimeStr,
        duration: settings.pomodoro,
        type: 'pomodoro',
        taskName: activeTask ? activeTask.title : 'Focus Session',
        categoryId: activeCategoryId
      };
      history.push(logItem);
      saveToStorage(STORAGE_KEYS.HISTORY, history);

      if (activeTask) {
        activeTask.completedPomodoros = (activeTask.completedPomodoros || 0) + 1;
        if (settings.autoCheckTasks && activeTask.completedPomodoros >= activeTask.estPomodoros) {
          activeTask.completed = true;
        }
        saveToStorage(STORAGE_KEYS.TASKS, tasks);
        renderTasks();
      }

      sessionCount++;
      saveToStorage(STORAGE_KEYS.SESSION_COUNT, sessionCount);

      updateDailyGoalUI();

      if (sessionCount % (settings.longBreakInterval || 4) === 0) {
        switchMode('longBreak');
      } else {
        switchMode('shortBreak');
      }

      if (settings.autoStartBreaks) {
        setTimeout(startTimer, 1000);
      }
    } else {
      switchMode('pomodoro');
      if (settings.autoStartPomodoros) {
        setTimeout(startTimer, 1000);
      }
    }
  }

  // --- TASK MANAGEMENT ---
  function renderTasks() {
    tasksContainerEl.innerHTML = '';

    let displayedTasks = [...tasks];
    if (settings.checkToBottom) {
      displayedTasks.sort((a, b) => (a.completed === b.completed ? 0 : a.completed ? 1 : -1));
    }

    displayedTasks.forEach(task => {
      const taskEl = document.createElement('div');
      taskEl.className = `task-item ${task.active ? 'active' : ''} ${task.completed ? 'completed' : ''}`;
      taskEl.dataset.id = task.id;

      const category = getCategoryById(task.categoryId || 'general');

      taskEl.innerHTML = `
        <div class="task-item-left">
          <div class="task-check-circle" title="${task.completed ? 'Mark incomplete' : 'Mark complete'}">
            ${task.completed ? '✓' : ''}
          </div>
          <div class="task-item-title-wrapper">
            <div class="task-title">
              <span class="category-dot" style="background-color: ${category.color}" title="${escapeHTML(category.name)}"></span>
              ${escapeHTML(task.title)}
            </div>
            ${task.note ? `<div class="task-note-view" title="Click to expand/collapse note">📝 ${escapeHTML(task.note)}</div>` : ''}
          </div>
        </div>
        <div class="task-item-right">
          <span class="pomo-count-badge">${task.completedPomodoros || 0}/${task.estPomodoros || 1}</span>
          <button class="task-item-menu-btn" title="Edit Task">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
              <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"/>
            </svg>
          </button>
        </div>
      `;

      const checkCircle = taskEl.querySelector('.task-check-circle');
      checkCircle.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTaskComplete(task.id);
      });

      const noteViewEl = taskEl.querySelector('.task-note-view');
      if (noteViewEl) {
        noteViewEl.addEventListener('click', (e) => {
          e.stopPropagation();
          noteViewEl.classList.toggle('expanded');
        });
      }

      const menuBtn = taskEl.querySelector('.task-item-menu-btn');
      menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openEditTaskForm(task.id);
      });

      taskEl.addEventListener('click', () => {
        setActiveTask(task.id);
      });

      tasksContainerEl.appendChild(taskEl);
    });

    updateTasksSummaryFooter();
    updateSessionUI();
  }

  function setActiveTask(taskId) {
    tasks.forEach(t => {
      t.active = (t.id === taskId);
    });
    saveToStorage(STORAGE_KEYS.TASKS, tasks);
    renderTasks();
  }

  function toggleTaskComplete(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (task) {
      task.completed = !task.completed;
      saveToStorage(STORAGE_KEYS.TASKS, tasks);
      renderTasks();
    }
  }

  function openAddTaskForm() {
    editingTaskId = null;
    taskTitleInputEl.value = '';
    taskEstInputEl.value = 1;
    updateCategoryPickerUI('general');
    taskNoteInputEl.value = '';
    taskNoteInputEl.classList.add('hidden');
    addNoteBtnEl.classList.remove('hidden');
    taskDeleteBtnEl.classList.add('hidden');
    taskCategoryPopoverEl.classList.add('hidden');

    addTaskBtnEl.classList.add('hidden');
    taskFormCardEl.classList.remove('hidden');
    taskTitleInputEl.focus();
  }

  function openEditTaskForm(taskId) {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    editingTaskId = taskId;
    taskTitleInputEl.value = task.title;
    taskEstInputEl.value = task.estPomodoros || 1;
    updateCategoryPickerUI(task.categoryId || 'general');
    taskNoteInputEl.value = task.note || '';

    if (task.note) {
      taskNoteInputEl.classList.remove('hidden');
      addNoteBtnEl.classList.add('hidden');
    } else {
      taskNoteInputEl.classList.add('hidden');
      addNoteBtnEl.classList.remove('hidden');
    }

    taskDeleteBtnEl.classList.remove('hidden');
    addTaskBtnEl.classList.add('hidden');
    taskCategoryPopoverEl.classList.add('hidden');
    taskFormCardEl.classList.remove('hidden');
    taskTitleInputEl.focus();
  }

  function closeTaskForm() {
    editingTaskId = null;
    taskFormCardEl.classList.add('hidden');
    addTaskBtnEl.classList.remove('hidden');
    taskCategoryPopoverEl.classList.add('hidden');
  }

  function saveTask() {
    const title = taskTitleInputEl.value.trim();
    if (!title) return;

    const estPomodoros = parseInt(taskEstInputEl.value, 10) || 1;
    const categoryId = selectedTaskCategoryId || 'general';
    const note = taskNoteInputEl.value.trim();

    if (editingTaskId) {
      const task = tasks.find(t => t.id === editingTaskId);
      if (task) {
        task.title = title;
        task.estPomodoros = estPomodoros;
        task.categoryId = categoryId;
        task.note = note;
      }
    } else {
      const newTask = {
        id: Date.now().toString(),
        title: title,
        estPomodoros: estPomodoros,
        completedPomodoros: 0,
        categoryId: categoryId,
        note: note,
        completed: false,
        active: tasks.length === 0
      };
      tasks.push(newTask);
    }

    if (note) {
      const now = new Date();
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      notes.unshift({
        id: Date.now().toString(),
        content: note,
        date: dateStr,
        associatedTaskName: title
      });
      saveToStorage(STORAGE_KEYS.NOTES, notes);
    }

    saveToStorage(STORAGE_KEYS.TASKS, tasks);
    closeTaskForm();
    renderTasks();
  }

  function deleteTask(taskId) {
    tasks = tasks.filter(t => t.id !== taskId);
    saveToStorage(STORAGE_KEYS.TASKS, tasks);
    closeTaskForm();
    renderTasks();
  }

  function updateTasksSummaryFooter() {
    if (tasks.length === 0) {
      tasksSummaryFooterEl.classList.add('hidden');
      return;
    }

    tasksSummaryFooterEl.classList.remove('hidden');
    const totalEst = tasks.reduce((sum, t) => sum + (t.estPomodoros || 1), 0);
    const totalAct = tasks.reduce((sum, t) => sum + (t.completedPomodoros || 0), 0);
    summaryPomoCountEl.textContent = `Pomos: ${totalAct} / ${totalEst}`;

    const remPomos = Math.max(0, totalEst - totalAct);
    const remMins = remPomos * settings.pomodoro;

    const finishDate = new Date(Date.now() + remMins * 60 * 1000);
    const timeStr = finishDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    summaryFinishAtEl.textContent = `Finish At: ${timeStr}`;
  }

  // --- SESSION TEMPLATES LOGIC ---
  function populateLoadTemplateDropdown() {
    if (!loadTemplateSelectEl || !tasksTemplateRowEl) return;

    if (templates.length === 0) {
      tasksTemplateRowEl.classList.add('hidden');
    } else {
      tasksTemplateRowEl.classList.remove('hidden');
    }

    loadTemplateSelectEl.innerHTML = '<option value="">-- Select Template --</option>';
    templates.forEach(tpl => {
      const opt = document.createElement('option');
      opt.value = tpl.id;
      opt.textContent = tpl.name;
      loadTemplateSelectEl.appendChild(opt);
    });
  }

  function loadSelectedTemplate(templateId) {
    if (!templateId) return;
    const tpl = templates.find(t => t.id === templateId);
    if (!tpl || !tpl.tasks) return;

    tpl.tasks.forEach(tItem => {
      tasks.push({
        id: Date.now().toString() + Math.random().toString(36).substr(2, 4),
        title: tItem.name || tItem.title || 'Task',
        estPomodoros: parseInt(tItem.estPomodoros, 10) || 1,
        completedPomodoros: 0,
        categoryId: tItem.categoryId || 'general',
        note: '',
        completed: false,
        active: tasks.length === 0
      });
    });

    saveToStorage(STORAGE_KEYS.TASKS, tasks);
    renderTasks();
    loadTemplateSelectEl.value = '';
  }

  function renderTemplateSettings() {
    existingTemplatesListEl.innerHTML = '';
    if (templates.length === 0) {
      existingTemplatesListEl.innerHTML = '<div style="font-size:12px; color:#888;">No saved templates yet.</div>';
      return;
    }

    templates.forEach(tpl => {
      const itemEl = document.createElement('div');
      itemEl.className = 'existing-template-item';
      itemEl.innerHTML = `
        <span>${escapeHTML(tpl.name)} (${(tpl.tasks || []).length} tasks)</span>
        <button type="button" class="btn-delete" style="font-size:12px;" data-id="${tpl.id}">Delete</button>
      `;

      itemEl.querySelector('button').addEventListener('click', () => {
        deleteTemplate(tpl.id);
      });

      existingTemplatesListEl.appendChild(itemEl);
    });
  }

  function addTemplateTaskRow(name = '', est = 1, catId = 'general') {
    const row = document.createElement('div');
    row.className = 'template-task-row';

    let catOptionsHTML = '';
    categories.forEach(c => {
      catOptionsHTML += `<option value="${c.id}" ${c.id === catId ? 'selected' : ''}>${escapeHTML(c.name)}</option>`;
    });

    row.innerHTML = `
      <input type="text" class="tpl-task-name" placeholder="Task Name" value="${escapeHTML(name)}" />
      <input type="number" class="tpl-task-est" value="${est}" min="1" max="99" />
      <select class="tpl-task-cat">${catOptionsHTML}</select>
      <button type="button" class="btn-delete remove-tpl-row-btn">&times;</button>
    `;

    row.querySelector('.remove-tpl-row-btn').addEventListener('click', () => {
      row.remove();
    });

    templateTasksRowsEl.appendChild(row);
  }

  function saveTemplateFromBuilder() {
    const name = templateNameInputEl.value.trim();
    if (!name) {
      alert('Please enter a template name.');
      return;
    }

    const taskRows = templateTasksRowsEl.querySelectorAll('.template-task-row');
    const tTasks = [];

    taskRows.forEach(r => {
      const tName = r.querySelector('.tpl-task-name').value.trim();
      const tEst = parseInt(r.querySelector('.tpl-task-est').value, 10) || 1;
      const tCat = r.querySelector('.tpl-task-cat').value || 'general';

      if (tName) {
        tTasks.push({ name: tName, estPomodoros: tEst, categoryId: tCat });
      }
    });

    if (tTasks.length === 0) {
      alert('Please add at least one task to the template.');
      return;
    }

    const newTemplate = {
      id: Date.now().toString(),
      name: name,
      tasks: tTasks
    };

    templates.push(newTemplate);
    saveToStorage(STORAGE_KEYS.TEMPLATES, templates);

    templateNameInputEl.value = '';
    templateTasksRowsEl.innerHTML = '';
    addTemplateTaskRow();
    renderTemplateSettings();
    populateLoadTemplateDropdown();
  }

  function deleteTemplate(id) {
    templates = templates.filter(t => t.id !== id);
    saveToStorage(STORAGE_KEYS.TEMPLATES, templates);
    renderTemplateSettings();
    populateLoadTemplateDropdown();
  }

  // --- SESSION NOTES VIEWER PANEL LOGIC (READ-ONLY) ---
  function openNotesPanel() {
    renderNotesViewerList();
    notesPanelEl.classList.remove('hidden');
  }

  function closeNotesPanel() {
    notesPanelEl.classList.add('hidden');
  }

  function deleteNote(id) {
    notes = notes.filter(n => n.id !== id);
    saveToStorage(STORAGE_KEYS.NOTES, notes);
    renderNotesViewerList();
  }

  function renderNotesViewerList() {
    if (!notesViewerListEl) return;
    notesViewerListEl.innerHTML = '';

    if (notes.length === 0) {
      notesViewerListEl.innerHTML = '<div class="empty-detail-msg">No session notes saved yet. Add notes while editing your tasks!</div>';
      return;
    }

    notes.forEach(note => {
      const card = document.createElement('div');
      card.className = 'note-card-item';
      card.innerHTML = `
        <div class="note-card-header">
          <span>${escapeHTML(note.date)}</span>
          ${note.associatedTaskName ? `<span class="note-task-badge">${escapeHTML(note.associatedTaskName)}</span>` : ''}
          <button class="note-delete-btn" title="Delete Note" data-id="${note.id}">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
          </button>
        </div>
        <div class="note-card-content">${escapeHTML(note.content)}</div>
      `;

      card.querySelector('.note-delete-btn').addEventListener('click', () => {
        deleteNote(note.id);
      });

      notesViewerListEl.appendChild(card);
    });
  }

  // --- SUPPORT / DONATION MODAL LOGIC ---
  function openSupportModal() {
    if (supportModalEl) {
      supportModalEl.classList.remove('hidden');
    }
  }

  function closeSupportModal() {
    if (supportModalEl) {
      supportModalEl.classList.add('hidden');
    }
  }

  function copyCryptoAddress() {
    if (!cryptoAddressTextEl || !copyAddressBtnEl) return;
    const addr = cryptoAddressTextEl.textContent.trim();
    navigator.clipboard.writeText(addr).then(() => {
      copyAddressBtnEl.textContent = 'Copied!';
      setTimeout(() => {
        copyAddressBtnEl.textContent = 'Copy';
      }, 2000);
    }).catch(err => {
      console.warn('Clipboard copy error:', err);
    });
  }

  // --- REPORT MODAL LOGIC & CHARTS ---
  function openReportModal() {
    renderReportSummary();
    renderReportDetail();
    reportModalEl.classList.remove('hidden');
  }

  function closeReportModal() {
    reportModalEl.classList.add('hidden');
  }

  function renderReportSummary() {
    const totalMins = history.reduce((sum, item) => sum + (item.duration || 0), 0);
    const totalHours = (totalMins / 60).toFixed(1);
    statHoursEl.textContent = totalHours;

    statDaysEl.textContent = accessLogs.length;

    const streak = calculateStreak(accessLogs);
    statStreakEl.textContent = streak;

    drawFocusChart();
    renderFocusBySubject();
    renderStreakHeatmap();
  }

  function calculateStreak(logs) {
    if (!logs || logs.length === 0) return 0;
    const sorted = [...logs].sort().reverse();
    const today = new Date().toISOString().split('T')[0];
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterday = yesterdayDate.toISOString().split('T')[0];

    let streak = 0;
    let currDate = new Date();
    
    if (sorted[0] !== today && sorted[0] !== yesterday) {
      return 0;
    }

    if (sorted[0] === today) {
      currDate = new Date();
    } else {
      currDate = yesterdayDate;
    }

    while (true) {
      const dateStr = currDate.toISOString().split('T')[0];
      if (logs.includes(dateStr)) {
        streak++;
        currDate.setDate(currDate.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }

  function drawFocusChart() {
    const ctx = focusChartCanvas.getContext('2d');
    const width = focusChartCanvas.width = focusChartCanvas.parentElement.clientWidth || 400;
    const height = focusChartCanvas.height = 180;

    ctx.clearRect(0, 0, width, height);

    let labels = [];
    let hoursData = [];
    let rangeText = '';

    const now = new Date();

    if (reportPeriod === 'week') {
      now.setDate(now.getDate() + reportOffset * 7);
      const dayOfWeek = now.getDay();
      const distanceToMon = (dayOfWeek + 6) % 7;
      const monDate = new Date(now);
      monDate.setDate(now.getDate() - distanceToMon);

      labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      for (let i = 0; i < 7; i++) {
        const d = new Date(monDate);
        d.setDate(monDate.getDate() + i);
        const dStr = d.toISOString().split('T')[0];
        const dayMins = history
          .filter(h => h.date === dStr)
          .reduce((sum, h) => sum + (h.duration || 0), 0);
        hoursData.push(dayMins / 60);
      }

      const startLabel = monDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const sunDate = new Date(monDate);
      sunDate.setDate(monDate.getDate() + 6);
      const endLabel = sunDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      rangeText = `${startLabel} - ${endLabel}`;

    } else if (reportPeriod === 'month') {
      const targetDate = new Date(now.getFullYear(), now.getMonth() + reportOffset, 1);
      const year = targetDate.getFullYear();
      const month = targetDate.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();

      rangeText = targetDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

      for (let day = 1; day <= daysInMonth; day++) {
        labels.push(day.toString());
        const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayMins = history
          .filter(h => h.date === dStr)
          .reduce((sum, h) => sum + (h.duration || 0), 0);
        hoursData.push(dayMins / 60);
      }

    } else if (reportPeriod === 'year') {
      const targetYear = now.getFullYear() + reportOffset;
      rangeText = `${targetYear}`;
      labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

      for (let m = 0; m < 12; m++) {
        const monthPrefix = `${targetYear}-${String(m + 1).padStart(2, '0')}`;
        const monthMins = history
          .filter(h => h.date && h.date.startsWith(monthPrefix))
          .reduce((sum, h) => sum + (h.duration || 0), 0);
        hoursData.push(monthMins / 60);
      }
    }

    dateRangeTextEl.textContent = rangeText;

    const count = hoursData.length;
    const maxVal = Math.max(...hoursData, 2);
    const paddingLeft = 30;
    const paddingBottom = 30;
    const chartW = width - paddingLeft - 20;
    const chartH = height - paddingBottom - 20;

    ctx.strokeStyle = '#eeeeee';
    ctx.lineWidth = 1;
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#888888';

    const gridSteps = 3;
    for (let i = 0; i <= gridSteps; i++) {
      const val = (maxVal / gridSteps) * i;
      const y = height - paddingBottom - (val / maxVal) * chartH;

      ctx.beginPath();
      ctx.moveTo(paddingLeft, y);
      ctx.lineTo(width - 10, y);
      ctx.stroke();

      ctx.fillText(val.toFixed(1), 5, y + 3);
    }

    const slotW = chartW / count;
    const barWidth = Math.max(3, Math.min(28, slotW * 0.55));

    for (let i = 0; i < count; i++) {
      const hours = hoursData[i];
      const x = paddingLeft + i * slotW + slotW / 2 - barWidth / 2;
      const barH = (hours / maxVal) * chartH;
      const y = height - paddingBottom - barH;

      ctx.fillStyle = MODE_COLORS.pomodoro;
      if (barH > 0) {
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y, barWidth, barH, [4, 4, 0, 0]) : ctx.rect(x, y, barWidth, barH);
        ctx.fill();
      } else {
        ctx.fillStyle = '#e0e0e0';
        ctx.fillRect(x, height - paddingBottom - 3, barWidth, 3);
      }

      let showLabel = true;
      if (reportPeriod === 'month') {
        const dayNum = i + 1;
        showLabel = (dayNum === 1 || dayNum % 5 === 0 || dayNum === count);
      }

      if (showLabel) {
        ctx.fillStyle = '#666666';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(labels[i], x + barWidth / 2, height - 10);
      }
    }
  }

  function renderFocusBySubject() {
    if (!subjectFocusListEl) return;
    subjectFocusListEl.innerHTML = '';

    const catMinsMap = {};
    categories.forEach(c => catMinsMap[c.id] = 0);

    history.forEach(item => {
      const cId = item.categoryId || 'general';
      catMinsMap[cId] = (catMinsMap[cId] || 0) + (item.duration || 0);
    });

    const activeCatIds = Object.keys(catMinsMap).filter(id => catMinsMap[id] > 0);

    if (activeCatIds.length === 0) {
      subjectFocusListEl.innerHTML = '<div style="font-size:13px; color:#888; padding:8px 0;">No subject data yet. Start tagging your tasks!</div>';
      return;
    }

    const maxMins = Math.max(...activeCatIds.map(id => catMinsMap[id]), 1);

    activeCatIds.forEach(id => {
      const cat = getCategoryById(id);
      const hrs = (catMinsMap[id] / 60).toFixed(1);
      const pct = (catMinsMap[id] / maxMins) * 100;

      const row = document.createElement('div');
      row.className = 'subject-bar-row';
      row.innerHTML = `
        <span class="subject-bar-label" title="${escapeHTML(cat.name)}">${escapeHTML(cat.name)}</span>
        <div class="subject-bar-track">
          <div class="subject-bar-fill" style="width: ${pct}%; background-color: ${cat.color}"></div>
        </div>
        <span class="subject-bar-value">${hrs} hrs</span>
      `;
      subjectFocusListEl.appendChild(row);
    });
  }

  // --- STREAK CALENDAR HEATMAP (FULL CURRENT YEAR GRID) ---
  function renderStreakHeatmap() {
    if (!streakHeatmapContainerEl) return;
    streakHeatmapContainerEl.innerHTML = '';

    const dateHoursMap = {};
    history.forEach(item => {
      if (item.date) {
        dateHoursMap[item.date] = (dateHoursMap[item.date] || 0) + (item.duration || 0) / 60;
      }
    });

    const currentYear = new Date().getFullYear();
    const startDate = new Date(currentYear, 0, 1);
    const endDate = new Date(currentYear, 11, 31);

    const startDayOfWeek = startDate.getDay();
    const daysInYear = Math.round((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;

    const wrapperEl = document.createElement('div');
    wrapperEl.className = 'heatmap-wrapper';

    const monthsRowEl = document.createElement('div');
    monthsRowEl.className = 'heatmap-months-row';

    const monthStartCols = {};
    const cellItems = [];

    for (let p = 0; p < startDayOfWeek; p++) {
      cellItems.push({ isPad: true });
    }

    for (let i = 0; i < daysInYear; i++) {
      const d = new Date(currentYear, 0, 1 + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const dStr = `${yyyy}-${mm}-${dd}`;

      const monthIdx = d.getMonth();
      const currentCellIndex = cellItems.length;
      const colIndex = Math.floor(currentCellIndex / 7);

      if (monthStartCols[monthIdx] === undefined && d.getDate() <= 7) {
        monthStartCols[monthIdx] = colIndex;
      }

      const hrs = dateHoursMap[dStr] || 0;
      cellItems.push({
        isPad: false,
        date: dStr,
        displayDate: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        hours: hrs
      });
    }

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let m = 0; m < 12; m++) {
      const col = monthStartCols[m] !== undefined ? monthStartCols[m] : Math.floor((m * 30.5 + startDayOfWeek) / 7);
      const span = document.createElement('span');
      span.textContent = monthNames[m];
      span.style.gridColumnStart = (col + 1).toString();
      monthsRowEl.appendChild(span);
    }

    const gridEl = document.createElement('div');
    gridEl.className = 'heatmap-grid';

    cellItems.forEach(item => {
      const cell = document.createElement('div');
      if (item.isPad) {
        cell.className = 'heatmap-cell empty-pad';
      } else {
        cell.className = 'heatmap-cell';
        let level = 0;
        if (item.hours > 1.5) level = 3;
        else if (item.hours > 0.5) level = 2;
        else if (item.hours > 0) level = 1;

        cell.classList.add(`level-${level}`);
        cell.title = `${item.displayDate}: ${item.hours.toFixed(1)} hrs`;
      }
      gridEl.appendChild(cell);
    });

    wrapperEl.appendChild(monthsRowEl);
    wrapperEl.appendChild(gridEl);
    streakHeatmapContainerEl.appendChild(wrapperEl);
  }

  function renderReportDetail() {
    detailTableBodyEl.innerHTML = '';
    if (history.length === 0) {
      detailEmptyMsgEl.classList.remove('hidden');
      return;
    }

    detailEmptyMsgEl.classList.add('hidden');
    const sortedHistory = [...history].reverse();

    sortedHistory.forEach(item => {
      const tr = document.createElement('tr');
      const cat = getCategoryById(item.categoryId || 'general');
      tr.innerHTML = `
        <td>${item.date} ${item.time || ''}</td>
        <td>
          <span class="category-dot" style="background-color: ${cat.color}"></span>
          ${escapeHTML(item.taskName || 'Focus Session')}
        </td>
        <td>${item.duration} min</td>
      `;
      detailTableBodyEl.appendChild(tr);
    });
  }

  // --- SETTINGS MODAL LOGIC ---
  function openSettingsModal() {
    populateSettingsInputs();
    renderCategoriesSettings();
    renderTemplateSettings();
    if (templateTasksRowsEl.children.length === 0) {
      addTemplateTaskRow();
    }
    settingsModalEl.classList.remove('hidden');
  }

  function closeSettingsModal() {
    settingsModalEl.classList.add('hidden');
  }

  function populateSettingsInputs() {
    settingPomoTimeEl.value = settings.pomodoro;
    settingShortTimeEl.value = settings.shortBreak;
    settingLongTimeEl.value = settings.longBreak;
    settingAutoBreaksEl.checked = !!settings.autoStartBreaks;
    settingAutoPomosEl.checked = !!settings.autoStartPomodoros;
    settingLongIntervalEl.value = settings.longBreakInterval || 4;
    settingDailyGoalEl.value = settings.dailyGoal || 6;
    settingAutoCheckTasksEl.checked = !!settings.autoCheckTasks;
    settingCheckToBottomEl.checked = settings.checkToBottom !== false;
    settingAlarmSoundEl.value = settings.alarmSound || 'schoolBell';
    settingAlarmVolumeEl.value = settings.alarmVolume !== undefined ? settings.alarmVolume : 80;
    volumeValDisplayEl.textContent = settings.alarmVolume !== undefined ? settings.alarmVolume : 80;

    themeSwatchBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.color === settings.themeColor);
    });
  }

  function renderCategoriesSettings() {
    categoriesSettingsGridEl.innerHTML = '';
    categories.forEach(cat => {
      const group = document.createElement('div');
      group.className = 'category-input-group';
      group.innerHTML = `
        <span class="category-dot" style="background-color: ${cat.color}"></span>
        <input type="text" data-id="${cat.id}" value="${escapeHTML(cat.name)}" ${cat.id === 'general' ? 'disabled' : ''} />
      `;
      categoriesSettingsGridEl.appendChild(group);
    });
  }

  function saveSettingsFromModal() {
    const pomo = parseInt(settingPomoTimeEl.value, 10) || 25;
    const shortB = parseInt(settingShortTimeEl.value, 10) || 5;
    const longB = parseInt(settingLongTimeEl.value, 10) || 15;
    const interval = parseInt(settingLongIntervalEl.value, 10) || 4;
    const dGoal = parseInt(settingDailyGoalEl.value, 10) || 6;

    settings.pomodoro = Math.max(1, pomo);
    settings.shortBreak = Math.max(1, shortB);
    settings.longBreak = Math.max(1, longB);
    settings.longBreakInterval = Math.max(1, interval);
    settings.dailyGoal = Math.max(1, dGoal);
    settings.autoStartBreaks = settingAutoBreaksEl.checked;
    settings.autoStartPomodoros = settingAutoPomosEl.checked;
    settings.autoCheckTasks = settingAutoCheckTasksEl.checked;
    settings.checkToBottom = settingCheckToBottomEl.checked;
    settings.alarmSound = settingAlarmSoundEl.value;
    settings.alarmVolume = parseInt(settingAlarmVolumeEl.value, 10);

    const catInputs = categoriesSettingsGridEl.querySelectorAll('input');
    catInputs.forEach(inp => {
      const cId = inp.dataset.id;
      const cat = categories.find(c => c.id === cId);
      if (cat && cId !== 'general') {
        cat.name = inp.value.trim() || cat.name;
      }
    });
    saveToStorage(STORAGE_KEYS.CATEGORIES, categories);
    renderCategoryPopover();

    saveToStorage(STORAGE_KEYS.SETTINGS, settings);

    if (!isRunning) {
      timeLeft = (settings[currentMode] || 25) * 60;
      updateTimerDisplay();
    }

    updateDailyGoalUI();
    renderTasks();
    closeSettingsModal();
  }

  // --- DATA MANAGEMENT (EXPORT / IMPORT / RESET) ---
  function exportAllData() {
    const exportDataObj = {
      pomodoro_settings: settings,
      pomodoro_tasks: tasks,
      pomodoro_history: history,
      pomodoro_access_logs: accessLogs,
      pomodoro_session_count: sessionCount,
      pomodoro_notes: notes,
      pomodoro_templates: templates,
      pomodoro_categories: categories
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportDataObj, null, 2));
    const todayStr = new Date().toISOString().split('T')[0];
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `pomodoro-backup-${todayStr}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  }

  function importDataFromFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const imported = JSON.parse(e.target.result);
        if (imported.pomodoro_settings) localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(imported.pomodoro_settings));
        if (imported.pomodoro_tasks) localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(imported.pomodoro_tasks));
        if (imported.pomodoro_history) localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(imported.pomodoro_history));
        if (imported.pomodoro_access_logs) localStorage.setItem(STORAGE_KEYS.ACCESS_LOGS, JSON.stringify(imported.pomodoro_access_logs));
        if (imported.pomodoro_session_count) localStorage.setItem(STORAGE_KEYS.SESSION_COUNT, JSON.stringify(imported.pomodoro_session_count));
        if (imported.pomodoro_notes) localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(imported.pomodoro_notes));
        if (imported.pomodoro_templates) localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(imported.pomodoro_templates));
        if (imported.pomodoro_categories) localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(imported.pomodoro_categories));

        alert('Data imported successfully! The page will now refresh to apply changes.');
        window.location.reload();
      } catch (err) {
        alert('Invalid backup JSON file.');
        console.error('Import error:', err);
      }
    };
    reader.readAsText(file);
  }

  // --- UTILS ---
  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // --- EVENT LISTENERS ---
  function setupEventListeners() {
    modeTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        playClickSound();
        switchMode(btn.dataset.mode);
      });
    });

    startBtnEl.addEventListener('click', toggleTimer);

    // Add Task Form Triggers
    addTaskBtnEl.addEventListener('click', openAddTaskForm);
    taskCancelBtnEl.addEventListener('click', closeTaskForm);
    taskSaveBtnEl.addEventListener('click', saveTask);
    taskDeleteBtnEl.addEventListener('click', () => {
      if (editingTaskId) deleteTask(editingTaskId);
    });

    addNoteBtnEl.addEventListener('click', () => {
      taskNoteInputEl.classList.remove('hidden');
      addNoteBtnEl.classList.add('hidden');
      taskNoteInputEl.focus();
    });

    // Category Picker Popover trigger
    taskCategoryPickerBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      taskCategoryPopoverEl.classList.toggle('hidden');
    });

    estUpBtnEl.addEventListener('click', () => {
      taskEstInputEl.value = (parseInt(taskEstInputEl.value, 10) || 1) + 1;
    });
    estDownBtnEl.addEventListener('click', () => {
      const val = parseInt(taskEstInputEl.value, 10) || 1;
      if (val > 1) taskEstInputEl.value = val - 1;
    });

    // Load Template Select
    loadTemplateSelectEl.addEventListener('change', (e) => {
      loadSelectedTemplate(e.target.value);
    });

    // Tasks Options Menu
    tasksOptionsBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      tasksMenuDropdownEl.classList.toggle('hidden');
    });

    clearFinishedBtnEl.addEventListener('click', () => {
      tasks = tasks.filter(t => !t.completed);
      saveToStorage(STORAGE_KEYS.TASKS, tasks);
      renderTasks();
      tasksMenuDropdownEl.classList.add('hidden');
    });

    clearActPomosBtnEl.addEventListener('click', () => {
      tasks.forEach(t => t.completedPomodoros = 0);
      saveToStorage(STORAGE_KEYS.TASKS, tasks);
      renderTasks();
      tasksMenuDropdownEl.classList.add('hidden');
    });

    clearAllTasksBtnEl.addEventListener('click', () => {
      if (confirm('Are you sure you want to clear all tasks?')) {
        tasks = [];
        saveToStorage(STORAGE_KEYS.TASKS, tasks);
        renderTasks();
      }
      tasksMenuDropdownEl.classList.add('hidden');
    });

    // Navigation & Dropdown
    notesNavBtnEl.addEventListener('click', openNotesPanel);
    closeNotesBtnEl.addEventListener('click', closeNotesPanel);
    closeNotesFooterBtnEl.addEventListener('click', closeNotesPanel);

    // Support Modal Triggers
    if (supportFooterBtnEl) supportFooterBtnEl.addEventListener('click', openSupportModal);
    if (closeSupportModalEl) closeSupportModalEl.addEventListener('click', closeSupportModal);
    if (closeSupportFooterBtnEl) closeSupportFooterBtnEl.addEventListener('click', closeSupportModal);
    if (copyAddressBtnEl) copyAddressBtnEl.addEventListener('click', copyCryptoAddress);

    moreNavBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      moreMenuDropdownEl.classList.toggle('hidden');
    });

    toggleFullscreenBtnEl.addEventListener('click', () => {
      moreMenuDropdownEl.classList.add('hidden');
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => console.warn(err));
      } else {
        document.exitFullscreen().catch(err => console.warn(err));
      }
    });

    resetDataBtnEl.addEventListener('click', () => {
      moreMenuDropdownEl.classList.add('hidden');
      if (confirm('Are you sure you want to reset all data and history?')) {
        localStorage.clear();
        window.location.reload();
      }
    });

    document.addEventListener('click', (e) => {
      if (!tasksMenuDropdownEl.contains(e.target) && e.target !== tasksOptionsBtnEl) {
        tasksMenuDropdownEl.classList.add('hidden');
      }
      if (!moreMenuDropdownEl.contains(e.target) && e.target !== moreNavBtnEl) {
        moreMenuDropdownEl.classList.add('hidden');
      }
      if (taskCategoryPopoverEl && !taskCategoryPopoverEl.contains(e.target) && e.target !== taskCategoryPickerBtnEl && !taskCategoryPickerBtnEl.contains(e.target)) {
        taskCategoryPopoverEl.classList.add('hidden');
      }
    });

    // Report Modal events
    reportBtnEl.addEventListener('click', openReportModal);
    closeReportModalEl.addEventListener('click', closeReportModal);

    reportTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const targetTab = btn.dataset.tab;
        reportTabBtns.forEach(t => t.classList.toggle('active', t.dataset.tab === targetTab));
        reportTabContents.forEach(c => c.classList.toggle('hidden', c.id !== `report-tab-${targetTab}`));
      });
    });

    const filterToggleBtns = document.querySelectorAll('.filter-toggle-btn');
    filterToggleBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterToggleBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        reportPeriod = btn.dataset.period || 'week';
        reportOffset = 0;
        drawFocusChart();
      });
    });

    prevWeekBtnEl.addEventListener('click', () => {
      reportOffset--;
      drawFocusChart();
    });

    nextWeekBtnEl.addEventListener('click', () => {
      reportOffset++;
      drawFocusChart();
    });

    // Settings Modal events
    settingBtnEl.addEventListener('click', openSettingsModal);
    closeSettingsModalEl.addEventListener('click', closeSettingsModal);
    saveSettingsBtnEl.addEventListener('click', saveSettingsFromModal);

    addTemplateRowBtnEl.addEventListener('click', () => addTemplateTaskRow());
    saveTemplateBtnEl.addEventListener('click', saveTemplateFromBuilder);

    exportDataBtnEl.addEventListener('click', exportAllData);
    importDataBtnEl.addEventListener('click', () => importFileInputEl.click());
    importFileInputEl.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        importDataFromFile(e.target.files[0]);
      }
    });

    resetAllDataBtnEl.addEventListener('click', () => {
      if (confirm('Are you sure? This will delete all tasks, history, notes, templates, and settings.')) {
        localStorage.clear();
        window.location.reload();
      }
    });

    settingAlarmVolumeEl.addEventListener('input', (e) => {
      volumeValDisplayEl.textContent = e.target.value;
      playAlarmSound(settingAlarmSoundEl.value, parseInt(e.target.value, 10));
    });

    settingAlarmSoundEl.addEventListener('change', (e) => {
      playAlarmSound(e.target.value, parseInt(settingAlarmVolumeEl.value, 10));
    });

    if (testSoundBtnEl) {
      testSoundBtnEl.addEventListener('click', () => {
        playAlarmSound(settingAlarmSoundEl.value, parseInt(settingAlarmVolumeEl.value, 10));
      });
    }

    themeSwatchBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        themeSwatchBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        settings.themeColor = btn.dataset.color;
        applyTheme(settings.themeColor);
      });
    });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.key === ' ') {
        const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
        if (activeTag !== 'input' && activeTag !== 'textarea') {
          e.preventDefault();
          toggleTimer();
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);

})();
