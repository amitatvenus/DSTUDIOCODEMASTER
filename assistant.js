(() => {
  'use strict';
  const panel = document.getElementById('surbhiCompanion');
  if (!panel) return;
  const bubble = document.getElementById('assistantBubble');
  const stateLabel = document.getElementById('assistantStateLabel');
  const title = document.getElementById('assistantMessageTitle');
  const message = document.getElementById('assistantMessageText');
  const badge = document.getElementById('assistantExpressionBadge');
  const particles = document.getElementById('assistantParticles');
  const reopen = document.getElementById('assistantReopenBtn');
  const settingsDialog = document.getElementById('assistantSettingsDialog');
  const preferenceKey = 'codemasterSurbhiAssistantV2';
  const sessionClosedKey = 'codemasterSurbhiAssistantClosed';
  const defaults = {showOnLogin: true, animations: true, sound: false, minimizeDefault: false, messageFrequency: 'normal'};
  let preferences;
  try {preferences = {...defaults, ...JSON.parse(localStorage.getItem(preferenceKey) || '{}')}} catch {preferences = {...defaults}}
  let returnTimer = 0, bubbleTimer = 0, idleTimer = 0, currentState = 'idle';
  const states = {
    idle: {label: 'READY TO HELP', title: 'Hello, I’m Surbhi.', message: 'I’ll guide validated CodeMaster actions.', badge: '● ● ●', tone: 'info', duration: 0},
    guidance: {label: 'GUIDANCE', title: 'Here’s the next step.', message: 'Complete the highlighted information.', badge: 'i', tone: 'info', duration: 3000},
    thinking: {label: 'CHECKING', title: 'Let me verify this…', message: 'Reviewing the details and sequence.', badge: '•••', tone: 'info', duration: 0},
    success: {label: 'CORRECT ACTION', title: 'Great! You did it right.', message: 'That is the correct step.', badge: '✓', tone: 'success', duration: 2100},
    warning: {label: 'RECHECK REQUIRED', title: 'Oops! Let’s recheck.', message: 'Something needs your attention.', badge: '!', tone: 'warning', duration: 3100},
    duplicate: {label: 'DUPLICATE PREVENTED', title: 'Existing information found.', message: 'No duplicate code was created.', badge: '≠', tone: 'warning', duration: 3400},
    done: {label: 'PROCESS COMPLETED', title: 'DONE RIGHT', message: 'Process completed successfully.', badge: '✓✓', tone: 'completion', duration: 3600}
  };
  const save = () => localStorage.setItem(preferenceKey, JSON.stringify(preferences));
  const playTone = tone => {
    if (!preferences.sound) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext, context = new AudioContext(), oscillator = context.createOscillator(), gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = tone === 'warning' ? 250 : tone === 'completion' ? 650 : 480;
      gain.gain.setValueAtTime(.035, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .18);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + .19);
      oscillator.addEventListener('ended', () => context.close());
    } catch {}
  };
  const createConfetti = () => {
    if (!preferences.animations) return;
    particles.replaceChildren();
    const colors = ['#ffd34e','#32bd91','#49aee0','#9a69db','#f17e58'];
    for (let index = 0; index < 22; index++) {
      const piece = document.createElement('i');
      piece.className = 'surbhi-particle';
      piece.style.setProperty('--x', `${Math.round((Math.random() - .5) * 230)}px`);
      piece.style.setProperty('--y', `${Math.round((Math.random() - .65) * 210)}px`);
      piece.style.setProperty('--particle', colors[index % colors.length]);
      piece.style.animationDelay = `${index * 16}ms`;
      particles.appendChild(piece);
    }
    setTimeout(() => particles.replaceChildren(), 1500);
  };
  const show = () => {
    panel.classList.remove('hidden');
    reopen.classList.add('hidden');
    sessionStorage.removeItem(sessionClosedKey);
  };
  const hide = (forSession = true) => {
    panel.classList.add('hidden');
    reopen.classList.remove('hidden');
    if (forSession) sessionStorage.setItem(sessionClosedKey, 'true');
    clearTimeout(returnTimer);
    clearTimeout(bubbleTimer);
  };
  const minimize = value => {
    panel.classList.toggle('minimized', value);
    const button = document.getElementById('assistantMinimizeBtn');
    button.textContent = value ? '+' : '−';
    button.title = value ? 'Restore Surbhi' : 'Minimize Surbhi';
  };
  const shouldShow = (state, force) => force || ['warning','duplicate','done'].includes(state) || preferences.messageFrequency !== 'quiet';
  const react = (state = 'idle', options = {}) => {
    if (panel.classList.contains('hidden')) return;
    const config = states[state] || states.guidance;
    clearTimeout(returnTimer);
    clearTimeout(bubbleTimer);
    currentState = state;
    panel.dataset.state = 'idle';
    void panel.offsetWidth;
    panel.dataset.state = state;
    bubble.className = `surbhi-bubble ${options.tone || config.tone}`;
    stateLabel.textContent = options.label || config.label;
    title.textContent = options.title || config.title;
    message.textContent = options.message || config.message;
    badge.textContent = options.badge || config.badge;
    bubble.classList.toggle('is-hidden', !shouldShow(state, options.force));
    panel.classList.toggle('animations-on', preferences.animations);
    panel.classList.toggle('animations-off', !preferences.animations);
    if (state === 'done') createConfetti();
    playTone(options.tone || config.tone);
    const duration = options.duration ?? config.duration;
    if (duration) returnTimer = setTimeout(() => react('idle'), duration);
    if (state === 'idle') bubbleTimer = setTimeout(() => bubble.classList.add('is-hidden'), 4200);
  };
  const fromSystemMessage = textValue => {
    const text = String(textValue || '').trim(), normalized = text.toLowerCase();
    if (!text) return;
    const warningWords = ['required','missing','enter the','choose a','invalid','could not','cannot','must continue','permanently assigned','before testing','blocked','wrong'];
    const duplicateWords = ['duplicate','already exists','existing'];
    const successWords = ['saved','generated','created','completed','copied','updated','imported','downloaded','ready'];
    if (duplicateWords.some(word => normalized.includes(word))) react('duplicate', {message: text, force: true});
    else if (warningWords.some(word => normalized.includes(word))) react('warning', {message: text, force: true});
    else if (successWords.some(word => normalized.includes(word))) react('success', {message: text});
    else react('guidance', {message: text});
  };
  const inputs = {
    showOnLogin: document.getElementById('assistantShowOnLogin'),
    animations: document.getElementById('assistantAnimations'),
    sound: document.getElementById('assistantSound'),
    minimizeDefault: document.getElementById('assistantMinimizeDefault'),
    messageFrequency: document.getElementById('assistantMessageFrequency')
  };
  const syncSettings = () => Object.entries(inputs).forEach(([key, input]) => {
    if (input.type === 'checkbox') input.checked = Boolean(preferences[key]);
    else input.value = preferences[key];
  });
  const scheduleIdle = () => {
    clearInterval(idleTimer);
    const delay = preferences.messageFrequency === 'frequent' ? 45000 : preferences.messageFrequency === 'normal' ? 80000 : 0;
    if (!delay) return;
    idleTimer = setInterval(() => {
      if (currentState !== 'idle' || document.hidden || panel.classList.contains('hidden') || panel.classList.contains('minimized')) return;
      const messages = [['Ready when you are.','I’m watching the validated workflow.'],['Let’s do it right.','Complete each highlighted step in sequence.'],['Need help?','I’ll explain any validation that needs attention.']];
      const item = messages[Math.floor(Math.random() * messages.length)];
      react('idle', {title: item[0], message: item[1], force: true});
    }, delay);
  };
  Object.entries(inputs).forEach(([key, input]) => input.addEventListener('change', () => {
    preferences[key] = input.type === 'checkbox' ? input.checked : input.value;
    save();
    panel.classList.toggle('animations-on', preferences.animations);
    panel.classList.toggle('animations-off', !preferences.animations);
    if (key === 'minimizeDefault') minimize(preferences.minimizeDefault);
    if (key === 'messageFrequency') scheduleIdle();
  }));
  document.getElementById('assistantCloseBtn').addEventListener('click', () => hide(true));
  document.getElementById('assistantMinimizeBtn').addEventListener('click', () => minimize(!panel.classList.contains('minimized')));
  document.getElementById('assistantDemoBtn').addEventListener('click', () => {
    show();
    minimize(false);
    panel.classList.add('demo-running');
    const sequence = [
      ['thinking', {title: 'Thinking animation', message: 'Checking and reviewing the workflow.', force: true, duration: 0}],
      ['success', {title: 'Correct-action animation', message: 'Great! You did it right.', force: true, duration: 0}],
      ['warning', {title: 'Warning animation', message: 'Oops! Let’s recheck this step.', force: true, duration: 0}],
      ['duplicate', {title: 'Duplicate-prevention animation', message: 'Existing information found.', force: true, duration: 0}],
      ['done', {title: 'DONE RIGHT', message: 'Completion jump and confetti.', force: true, duration: 0}]
    ];
    let index = 0;
    const playNext = () => {
      if (index >= sequence.length) {
        panel.classList.remove('demo-running');
        react('idle', {title: 'Animation preview complete.', message: 'Surbhi will use these reactions during real work.', force: true});
        return;
      }
      react(sequence[index][0], sequence[index][1]);
      index += 1;
      setTimeout(playNext, 1850);
    };
    playNext();
  });
  reopen.addEventListener('click', () => {show();minimize(false);react('idle', {force: true})});
  document.getElementById('assistantSettingsBtn').addEventListener('click', () => {syncSettings();settingsDialog.showModal()});
  document.getElementById('assistantSettingsClose').addEventListener('click', () => settingsDialog.close());
  document.getElementById('assistantSettingsDone').addEventListener('click', () => settingsDialog.close());
  document.getElementById('assistantResetBtn').addEventListener('click', () => {
    preferences = {...defaults};
    localStorage.removeItem(preferenceKey);
    sessionStorage.removeItem(sessionClosedKey);
    syncSettings();
    show();
    minimize(false);
    panel.classList.add('animations-on');
    panel.classList.remove('animations-off');
    scheduleIdle();
    react('success', {message: 'Surbhi preferences restored.'});
  });
  settingsDialog.addEventListener('click', event => {if (event.target === settingsDialog) settingsDialog.close()});
  window.SurbhiAI = {
    react,
    fromSystemMessage,
    thinking: text => react('thinking', {message: text || states.thinking.message, force: true}),
    success: text => react('success', {message: text || states.success.message}),
    warning: text => react('warning', {message: text || states.warning.message, force: true}),
    duplicate: text => react('duplicate', {message: text || states.duplicate.message, force: true}),
    done: (doneTitle = 'DONE RIGHT', doneMessage = states.done.message) => react('done', {title: doneTitle, message: doneMessage, force: true}),
    open: show,
    close: () => hide(true),
    minimize
  };
  syncSettings();
  panel.classList.toggle('animations-on', preferences.animations);
  panel.classList.toggle('animations-off', !preferences.animations);
  if (preferences.showOnLogin && sessionStorage.getItem(sessionClosedKey) !== 'true') {
    show();
    minimize(preferences.minimizeDefault || window.innerHeight < 720);
    setTimeout(() => react('idle', {force: preferences.messageFrequency !== 'quiet'}), 450);
  } else hide(false);
  scheduleIdle();
  window.addEventListener('beforeunload', () => clearInterval(idleTimer));
})();
