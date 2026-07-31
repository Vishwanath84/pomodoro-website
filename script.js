/**
 * Pomofocus Clone - Single Page Application Script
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
    SESSION_COUNT: 'pomodoro_session_count'
  };

  const DEFAULT_SETTINGS = {
    pomodoro: 25,
    shortBreak: 5,
    longBreak: 15,
    longBreakInterval: 4,
    autoStartBreaks: false,
    autoStartPomodoros: false,
    alarmSound: 'kitchen',
    alarmVolume: 50,
    autoCheckTasks: false,
    checkToBottom: true,
    themeColor: '#ba4949'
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

  let currentMode = 'pomodoro'; // 'pomodoro', 'shortBreak', 'longBreak'
  let timeLeft = settings.pomodoro * 60;
  let isRunning = false;
  let timerInterval = null;
  let editingTaskId = null;
  let reportPeriod = 'week'; // 'week', 'month', 'year'
  let reportOffset = 0; // offset in weeks, months, or years

  // --- DOM ELEMENTS ---
  const bodyEl = document.body;
  const timerDisplayEl = document.getElementById('timer-display');
  const startBtnEl = document.getElementById('start-btn');
  const progressBarEl = document.getElementById('progress-bar');
  const sessionNumEl = document.getElementById('session-num');
  const sessionLabelEl = document.getElementById('session-label');
  const modeTabBtns = document.querySelectorAll('.mode-tabs .tab-btn');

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

  // Navigation Dropdown
  const moreNavBtnEl = document.getElementById('more-nav-btn');
  const moreMenuDropdownEl = document.getElementById('more-menu-dropdown');
  const toggleFullscreenBtnEl = document.getElementById('toggle-fullscreen-btn');
  const resetDataBtnEl = document.getElementById('reset-data-btn');
  const signinBtnEl = document.getElementById('signin-btn');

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
  const rankingHoursValEl = document.getElementById('ranking-hours-val');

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
  const settingAutoCheckTasksEl = document.getElementById('setting-auto-check-tasks');
  const settingCheckToBottomEl = document.getElementById('setting-check-to-bottom');
  const settingAlarmSoundEl = document.getElementById('setting-alarm-sound');
  const settingAlarmVolumeEl = document.getElementById('setting-alarm-volume');
  const volumeValDisplayEl = document.getElementById('volume-val-display');
  const themeSwatchBtns = document.querySelectorAll('.theme-swatch-btn');

  // --- AUDIO SYNTHESIZER (Web Audio API) ---
  let audioCtx = null;

  function initAudioContext() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        audioCtx = new AudioContext();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playClickSound() {
    try {
      initAudioContext();
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(200, audioCtx.currentTime + 0.05);
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.05);
    } catch (e) {
      console.warn('Audio click error:', e);
    }
  }

  function playAlarmSound() {
    try {
      initAudioContext();
      if (!audioCtx) return;
      const volumeRatio = (settings.alarmVolume || 50) / 100;
      if (volumeRatio <= 0) return;

      const soundType = settings.alarmSound || 'kitchen';
      const now = audioCtx.currentTime;

      if (soundType === 'kitchen') {
        // Kitchen alarm chime (3 fast rings)
        for (let i = 0; i < 3; i++) {
          const startTime = now + i * 0.25;
          const osc1 = audioCtx.createOscillator();
          const osc2 = audioCtx.createOscillator();
          const gain = audioCtx.createGain();

          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(880, startTime);
          osc2.type = 'triangle';
          osc2.frequency.setValueAtTime(1760, startTime);

          gain.gain.setValueAtTime(0.3 * volumeRatio, startTime);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.2);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(audioCtx.destination);

          osc1.start(startTime);
          osc2.start(startTime);
          osc1.stop(startTime + 0.2);
          osc2.stop(startTime + 0.2);
        }
      } else if (soundType === 'bell') {
        // Crystal bell chime
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        notes.forEach((freq, idx) => {
          const startTime = now + idx * 0.15;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, startTime);
          gain.gain.setValueAtTime(0.4 * volumeRatio, startTime);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.6);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(startTime);
          osc.stop(startTime + 0.6);
        });
      } else if (soundType === 'chime') {
        // Soft chime
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(659.25, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.4);
        gain.gain.setValueAtTime(0.4 * volumeRatio, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.8);
      } else if (soundType === 'bird') {
        // Digital bird chirp
        for (let i = 0; i < 2; i++) {
          const startTime = now + i * 0.2;
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1500, startTime);
          osc.frequency.linearRampToValueAtTime(3200, startTime + 0.1);
          gain.gain.setValueAtTime(0.3 * volumeRatio, startTime);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.12);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(startTime);
          osc.stop(startTime + 0.12);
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

    // Update document title
    const activeTask = getActiveTask();
    let statusText = 'Time to focus!';
    if (currentMode === 'shortBreak' || currentMode === 'longBreak') {
      statusText = 'Time for a break!';
    } else if (activeTask) {
      statusText = activeTask.title;
    }
    document.title = `${formatted} - ${statusText}`;

    // Progress bar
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

  function getActiveTask() {
    return tasks.find(t => t.active);
  }

  // --- TIMER CONTROLS & LOGIC ---
  function startTimer() {
    if (isRunning) return;
    initAudioContext();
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

    // Update active tab button
    modeTabBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === currentMode);
    });

    // Update Theme background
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

      // Record in history
      const logItem = {
        id: Date.now().toString(),
        date: todayStr,
        time: nowTimeStr,
        duration: settings.pomodoro,
        type: 'pomodoro',
        taskName: activeTask ? activeTask.title : 'Focus Session'
      };
      history.push(logItem);
      saveToStorage(STORAGE_KEYS.HISTORY, history);

      // Increment task pomodoros if active task exists
      if (activeTask) {
        activeTask.completedPomodoros = (activeTask.completedPomodoros || 0) + 1;
        if (settings.autoCheckTasks && activeTask.completedPomodoros >= activeTask.estPomodoros) {
          activeTask.completed = true;
        }
        saveToStorage(STORAGE_KEYS.TASKS, tasks);
        renderTasks();
      }

      // Increment Session Counter
      sessionCount++;
      saveToStorage(STORAGE_KEYS.SESSION_COUNT, sessionCount);

      // Determine next break mode
      if (sessionCount % (settings.longBreakInterval || 4) === 0) {
        switchMode('longBreak');
      } else {
        switchMode('shortBreak');
      }

      if (settings.autoStartBreaks) {
        setTimeout(startTimer, 1000);
      }
    } else {
      // Break completed -> Switch back to Pomodoro
      switchMode('pomodoro');

      if (settings.autoStartPomodoros) {
        setTimeout(startTimer, 1000);
      }
    }
  }

  // --- TASK MANAGEMENT ---
  function renderTasks() {
    tasksContainerEl.innerHTML = '';

    // Order tasks: if checkToBottom, move completed tasks to end
    let displayedTasks = [...tasks];
    if (settings.checkToBottom) {
      displayedTasks.sort((a, b) => (a.completed === b.completed ? 0 : a.completed ? 1 : -1));
    }

    displayedTasks.forEach(task => {
      const taskEl = document.createElement('div');
      taskEl.className = `task-item ${task.active ? 'active' : ''} ${task.completed ? 'completed' : ''}`;
      taskEl.dataset.id = task.id;

      taskEl.innerHTML = `
        <div class="task-item-left">
          <div class="task-check-circle" title="${task.completed ? 'Mark incomplete' : 'Mark complete'}">
            ${task.completed ? '✓' : ''}
          </div>
          <div>
            <div class="task-title">${escapeHTML(task.title)}</div>
            ${task.note ? `<div class="task-note-view">${escapeHTML(task.note)}</div>` : ''}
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

      // Event listeners for task elements
      const checkCircle = taskEl.querySelector('.task-check-circle');
      checkCircle.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTaskComplete(task.id);
      });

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
    taskNoteInputEl.value = '';
    taskNoteInputEl.classList.add('hidden');
    addNoteBtnEl.classList.remove('hidden');
    taskDeleteBtnEl.classList.add('hidden');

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
    taskFormCardEl.classList.remove('hidden');
    taskTitleInputEl.focus();
  }

  function closeTaskForm() {
    editingTaskId = null;
    taskFormCardEl.classList.add('hidden');
    addTaskBtnEl.classList.remove('hidden');
  }

  function saveTask() {
    const title = taskTitleInputEl.value.trim();
    if (!title) return;

    const estPomodoros = parseInt(taskEstInputEl.value, 10) || 1;
    const note = taskNoteInputEl.value.trim();

    if (editingTaskId) {
      // Edit existing task
      const task = tasks.find(t => t.id === editingTaskId);
      if (task) {
        task.title = title;
        task.estPomodoros = estPomodoros;
        task.note = note;
      }
    } else {
      // Create new task
      const newTask = {
        id: Date.now().toString(),
        title: title,
        estPomodoros: estPomodoros,
        completedPomodoros: 0,
        note: note,
        completed: false,
        active: tasks.length === 0 // Make active if first task
      };
      tasks.push(newTask);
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

  // --- REPORT MODAL LOGIC & CHARTS ---
  function openReportModal() {
    renderReportSummary();
    renderReportDetail();
    renderReportRanking();
    reportModalEl.classList.remove('hidden');
  }

  function closeReportModal() {
    reportModalEl.classList.add('hidden');
  }

  function renderReportSummary() {
    // 1. Calculate total focus hours
    const totalMins = history.reduce((sum, item) => sum + (item.duration || 0), 0);
    const totalHours = (totalMins / 60).toFixed(1);
    statHoursEl.textContent = totalHours;

    // 2. Days accessed
    statDaysEl.textContent = accessLogs.length;

    // 3. Day Streak
    const streak = calculateStreak(accessLogs);
    statStreakEl.textContent = streak;

    // 4. Draw Focus Chart
    drawFocusChart();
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
    
    // If user accessed today or yesterday, count streak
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

    // Draw Bar Chart Axes & Bars
    const count = hoursData.length;
    const maxVal = Math.max(...hoursData, 2); // At least 2 hrs on Y scale
    const paddingLeft = 30;
    const paddingBottom = 30;
    const chartW = width - paddingLeft - 20;
    const chartH = height - paddingBottom - 20;

    // Draw horizontal grid lines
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

    // Draw Bars & X Labels
    const slotW = chartW / count;
    const barWidth = Math.max(3, Math.min(28, slotW * 0.55));

    for (let i = 0; i < count; i++) {
      const hours = hoursData[i];
      const x = paddingLeft + i * slotW + slotW / 2 - barWidth / 2;
      const barH = (hours / maxVal) * chartH;
      const y = height - paddingBottom - barH;

      // Bar fill
      ctx.fillStyle = MODE_COLORS.pomodoro;
      if (barH > 0) {
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y, barWidth, barH, [4, 4, 0, 0]) : ctx.rect(x, y, barWidth, barH);
        ctx.fill();
      } else {
        // Zero bar placeholder line
        ctx.fillStyle = '#e0e0e0';
        ctx.fillRect(x, height - paddingBottom - 3, barWidth, 3);
      }

      // X Label rendering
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

  function renderReportDetail() {
    detailTableBodyEl.innerHTML = '';
    if (history.length === 0) {
      detailEmptyMsgEl.classList.remove('hidden');
      return;
    }

    detailEmptyMsgEl.classList.add('hidden');
    const sortedHistory = [...history].reverse(); // newest first

    sortedHistory.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.date} ${item.time || ''}</td>
        <td>${escapeHTML(item.taskName || 'Focus Session')}</td>
        <td>${item.duration} min</td>
      `;
      detailTableBodyEl.appendChild(tr);
    });
  }

  function renderReportRanking() {
    const totalMins = history.reduce((sum, item) => sum + (item.duration || 0), 0);
    const totalHours = (totalMins / 60).toFixed(1);
    rankingHoursValEl.textContent = `${totalHours} hrs`;
  }

  // --- SETTINGS MODAL LOGIC ---
  function openSettingsModal() {
    populateSettingsInputs();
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
    settingAutoCheckTasksEl.checked = !!settings.autoCheckTasks;
    settingCheckToBottomEl.checked = settings.checkToBottom !== false;
    settingAlarmSoundEl.value = settings.alarmSound || 'kitchen';
    settingAlarmVolumeEl.value = settings.alarmVolume || 50;
    volumeValDisplayEl.textContent = settings.alarmVolume || 50;

    // Highlight theme swatch
    themeSwatchBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.color === settings.themeColor);
    });
  }

  function saveSettingsFromModal() {
    const pomo = parseInt(settingPomoTimeEl.value, 10) || 25;
    const shortB = parseInt(settingShortTimeEl.value, 10) || 5;
    const longB = parseInt(settingLongTimeEl.value, 10) || 15;
    const interval = parseInt(settingLongIntervalEl.value, 10) || 4;

    settings.pomodoro = Math.max(1, pomo);
    settings.shortBreak = Math.max(1, shortB);
    settings.longBreak = Math.max(1, longB);
    settings.longBreakInterval = Math.max(1, interval);
    settings.autoStartBreaks = settingAutoBreaksEl.checked;
    settings.autoStartPomodoros = settingAutoPomosEl.checked;
    settings.autoCheckTasks = settingAutoCheckTasksEl.checked;
    settings.checkToBottom = settingCheckToBottomEl.checked;
    settings.alarmSound = settingAlarmSoundEl.value;
    settings.alarmVolume = parseInt(settingAlarmVolumeEl.value, 10);

    saveToStorage(STORAGE_KEYS.SETTINGS, settings);

    // If timer paused, reset duration to new settings
    if (!isRunning) {
      timeLeft = (settings[currentMode] || 25) * 60;
      updateTimerDisplay();
    }

    renderTasks();
    closeSettingsModal();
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
    // Mode tabs
    modeTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        switchMode(btn.dataset.mode);
      });
    });

    // Start / Pause button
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

    // Stepper buttons for Est Pomodoros
    estUpBtnEl.addEventListener('click', () => {
      taskEstInputEl.value = (parseInt(taskEstInputEl.value, 10) || 1) + 1;
    });
    estDownBtnEl.addEventListener('click', () => {
      const val = parseInt(taskEstInputEl.value, 10) || 1;
      if (val > 1) taskEstInputEl.value = val - 1;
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

    // More Navigation Dropdown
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
        settings = { ...DEFAULT_SETTINGS };
        tasks = [];
        history = [];
        accessLogs = [new Date().toISOString().split('T')[0]];
        sessionCount = 1;
        switchMode('pomodoro');
        renderTasks();
      }
    });

    signinBtnEl.addEventListener('click', () => {
      alert('Local Mode: You are using Pomofocus entirely offline! All data is saved safely in your browser localStorage.');
    });

    // Document click to close dropdowns
    document.addEventListener('click', (e) => {
      if (!tasksMenuDropdownEl.contains(e.target) && e.target !== tasksOptionsBtnEl) {
        tasksMenuDropdownEl.classList.add('hidden');
      }
      if (!moreMenuDropdownEl.contains(e.target) && e.target !== moreNavBtnEl) {
        moreMenuDropdownEl.classList.add('hidden');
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

    settingAlarmVolumeEl.addEventListener('input', (e) => {
      volumeValDisplayEl.textContent = e.target.value;
    });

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

  // --- INITIALIZE ON DOM READY ---
  document.addEventListener('DOMContentLoaded', init);

})();
