/* Standalone clone of LoginForm.jsx — no React, no GSAP. */

(function () {
  'use strict';

  // ─── easing (GSAP equivalents) ────────────────────────────────────────────
  const EASE = {
    expoOut: 'cubic-bezier(0.19, 1, 0.22, 1)',
    quadOut: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    power2InOut: 'cubic-bezier(0.455, 0.03, 0.515, 0.955)',
  };

  // ─── element state (mirrors GSAP's transform cache) ───────────────────────
  const state = new WeakMap();

  function getState(el) {
    if (!el) return null;
    let s = state.get(el);
    if (!s) {
      s = { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, skewX: 0 };
      state.set(el, s);
    }
    return s;
  }

  function render(el, dur, ease) {
    const s = getState(el);
    if (!s) return;
    el.style.transition = dur
      ? `transform ${dur}s ${ease || EASE.expoOut}`
      : 'none';
    el.style.transform =
      `translate(${s.x}px, ${s.y}px) ` +
      `rotate(${s.rotation}deg) ` +
      `scale(${s.scaleX}, ${s.scaleY}) ` +
      `skewX(${s.skewX}deg)`;
  }

  function to(el, props, dur, ease, delay) {
    if (!el) return;
    const apply = () => {
      const s = getState(el);
      Object.assign(s, props);
      render(el, dur === undefined ? 1 : dur, ease);
    };
    if (delay) setTimeout(apply, delay * 1000);
    else apply();
  }

  function setNow(el, props) {
    if (!el) return;
    Object.assign(getState(el), props);
    render(el, 0);
  }

  // ─── geometry helpers (identical to original script.js) ───────────────────
  function getPosition(el) {
    let xPos = 0, yPos = 0;
    while (el) {
      if (el.tagName === 'BODY') {
        const xScroll = el.scrollLeft || document.documentElement.scrollLeft;
        const yScroll = el.scrollTop || document.documentElement.scrollTop;
        xPos += el.offsetLeft - xScroll + el.clientLeft;
        yPos += el.offsetTop - yScroll + el.clientTop;
      } else {
        xPos += el.offsetLeft - el.scrollLeft + el.clientLeft;
        yPos += el.offsetTop - el.scrollTop + el.clientTop;
      }
      el = el.offsetParent;
    }
    return { x: xPos, y: yPos };
  }

  function getAngle(x1, y1, x2, y2) {
    return Math.atan2(y1 - y2, x1 - x2);
  }

  // ─── DOM refs ─────────────────────────────────────────────────────────────
  const svgContainer = document.querySelector('.svg-container');
  const form = document.getElementById('loginForm');
  const usernameEl = document.getElementById('loginUsername');
  const passwordEl = document.getElementById('loginPassword');
  const showPassEl = document.getElementById('showPass');
  const submitBtn = document.getElementById('loginBtn');
  const errorEl = document.getElementById('loginError');
  const card = document.getElementById('loginCard');
  const panel = document.getElementById('sessionPanel');
  const sessionName = document.getElementById('sessionName');
  const sessionRole = document.getElementById('sessionRole');
  const logoutBtn = document.getElementById('logoutBtn');

  const q = sel => svgContainer.querySelector(sel);

  const els = {
    eyeL: q('.eyeL'), eyeR: q('.eyeR'),
    nose: q('.nose'), mouth: q('.mouth'),
    mouthBG: q('.mouthBG'), mouthSmallBG: q('.mouthSmallBG'),
    mouthMediumBG: q('.mouthMediumBG'), mouthLargeBG: q('.mouthLargeBG'),
    mouthMaskPath: q('#mouthMaskPath'), mouthOutline: q('.mouthOutline'),
    tooth: q('.tooth'), tongue: q('.tongue'), chin: q('.chin'),
    face: q('.face'), eyebrow: q('.eyebrow'),
    outerEarL: q('.earL .outerEar'), outerEarR: q('.earR .outerEar'),
    earHairL: q('.earL .earHair'), earHairR: q('.earR .earHair'),
    hair: q('.hair'),
    bodyBG: q('.bodyBGnormal'), bodyBGchanged: q('.bodyBGchanged'),
    armL: q('.armL'), armR: q('.armR'), twoFingers: q('.twoFingers'),
  };

  // ─── module-level mirrors ─────────────────────────────────────────────────
  let eyesCovered = false;
  let mouthStatus = 'small';
  let eyeScale = 1;
  let scrollMax = 0;            // cached once on focus (like original)
  let svgCoords = {};
  let inputCoords = {};
  let screenCenter = 0;
  let blinkTimer = null;
  let uncoverTimer = null;
  let loading = false;

  // ─── mount: initial arm positions + blinking ──────────────────────────────
  setNow(els.armL, { x: -93, y: 220, rotation: 105 });
  setNow(els.armR, { x: -93, y: 220, rotation: -105 });

  function startBlinking(delay) {
    const d = delay ? Math.floor(Math.random() * delay) : 1;
    blinkTimer = setTimeout(() => {
      const prevL = getState(els.eyeL).scaleY;
      const prevR = getState(els.eyeR).scaleY;

      const sL = getState(els.eyeL), sR = getState(els.eyeR);
      sL.scaleY = 0; sR.scaleY = 0;
      render(els.eyeL, 0.1, 'linear');
      render(els.eyeR, 0.1, 'linear');

      setTimeout(() => {
        sL.scaleY = prevL; sR.scaleY = prevR;
        render(els.eyeL, 0.1, 'linear');
        render(els.eyeR, 0.1, 'linear');
        startBlinking(12);
      }, 110);
    }, d * 1000);
  }

  startBlinking(5);

  // ─── resetFace ────────────────────────────────────────────────────────────
  function resetFace() {
    const zero = { x: 0, y: 0 };
    to(els.eyeL, zero, 1); to(els.eyeR, zero, 1);
    to(els.nose, { x: 0, y: 0, scaleX: 1, scaleY: 1 }, 1);
    to(els.mouth, { x: 0, y: 0, rotation: 0 }, 1);
    to(els.chin, { x: 0, y: 0, scaleY: 1 }, 1);
    to(els.face, { x: 0, y: 0, skewX: 0 }, 1);
    to(els.eyebrow, { x: 0, y: 0, skewX: 0 }, 1);
    [els.outerEarL, els.outerEarR, els.earHairL, els.earHairR, els.hair]
      .forEach(el => to(el, { x: 0, y: 0, scaleY: 1 }, 1));
  }

  // ─── coverEyes / uncoverEyes ──────────────────────────────────────────────
  function coverEyes() {
    if (uncoverTimer) { clearTimeout(uncoverTimer); uncoverTimer = null; }
    els.armL.style.visibility = 'visible';
    els.armR.style.visibility = 'visible';
    to(els.armL, { x: -93, y: 10, rotation: 0 }, 0.45, EASE.quadOut);
    to(els.armR, { x: -93, y: 10, rotation: 0 }, 0.45, EASE.quadOut, 0.1);

    els.bodyBG.style.display = 'none';
    els.bodyBGchanged.style.display = 'block';
    eyesCovered = true;
  }

  function uncoverEyes() {
    to(els.armL, { y: 220 }, 1.35, EASE.quadOut);
    to(els.armR, { y: 220 }, 1.35, EASE.quadOut);
    setTimeout(() => {
      to(els.armL, { rotation: 105 }, 1.35, EASE.quadOut);
      to(els.armR, { rotation: -105 }, 1.35, EASE.quadOut);
    }, 100);

    uncoverTimer = setTimeout(() => {
      els.armL.style.visibility = 'hidden';
      els.armR.style.visibility = 'hidden';
      els.bodyBGchanged.style.display = 'none';
      els.bodyBG.style.display = 'block';
      eyesCovered = false;
    }, 1500);
  }

  // ─── calculateFaceMove (caret tracking) ───────────────────────────────────
  function calculateFaceMove() {
    if (!usernameEl) return;

    let carPos = usernameEl.selectionEnd;
    if (carPos == null || carPos === 0) carPos = usernameEl.value.length;

    const div = document.createElement('div');
    const span = document.createElement('span');
    const copyStyle = getComputedStyle(usernameEl);
    Array.from(copyStyle).forEach(p => { div.style.setProperty(p, copyStyle.getPropertyValue(p)); });
    div.style.position = 'absolute';
    div.style.visibility = 'hidden';
    document.body.appendChild(div);
    div.textContent = usernameEl.value.substr(0, carPos);
    span.textContent = usernameEl.value.substr(carPos) || '.';
    div.appendChild(span);

    const eyeLCoords = { x: svgCoords.x + 84, y: svgCoords.y + 76 };
    const eyeRCoords = { x: svgCoords.x + 113, y: svgCoords.y + 76 };
    const noseCoords = { x: svgCoords.x + 97, y: svgCoords.y + 81 };
    const mouthCoords = { x: svgCoords.x + 100, y: svgCoords.y + 100 };

    let eyeLAngle, eyeRAngle, noseAngle, mouthAngle;
    const caretCoords = getPosition(span);
    const dFromC = screenCenter - (caretCoords.x + (inputCoords.x || 0));

    if (usernameEl.scrollWidth <= scrollMax) {
      eyeLAngle = getAngle(eyeLCoords.x, eyeLCoords.y, inputCoords.x + caretCoords.x, inputCoords.y + 25);
      eyeRAngle = getAngle(eyeRCoords.x, eyeRCoords.y, inputCoords.x + caretCoords.x, inputCoords.y + 25);
      noseAngle = getAngle(noseCoords.x, noseCoords.y, inputCoords.x + caretCoords.x, inputCoords.y + 25);
      mouthAngle = getAngle(mouthCoords.x, mouthCoords.y, inputCoords.x + caretCoords.x, inputCoords.y + 25);
    } else {
      eyeLAngle = getAngle(eyeLCoords.x, eyeLCoords.y, inputCoords.x + scrollMax, inputCoords.y + 25);
      eyeRAngle = getAngle(eyeRCoords.x, eyeRCoords.y, inputCoords.x + scrollMax, inputCoords.y + 25);
      noseAngle = getAngle(noseCoords.x, noseCoords.y, inputCoords.x + scrollMax, inputCoords.y + 25);
      mouthAngle = getAngle(mouthCoords.x, mouthCoords.y, inputCoords.x + scrollMax, inputCoords.y + 25);
    }
    document.body.removeChild(div);

    const eyeLX = Math.cos(eyeLAngle) * 20, eyeLY = Math.sin(eyeLAngle) * 10;
    const eyeRX = Math.cos(eyeRAngle) * 20, eyeRY = Math.sin(eyeRAngle) * 10;
    const noseX = Math.cos(noseAngle) * 23, noseY = Math.sin(noseAngle) * 10;
    const mouthX = Math.cos(mouthAngle) * 23, mouthY = Math.sin(mouthAngle) * 10;
    const mouthR = Math.cos(mouthAngle) * 6;
    const chinX = mouthX * 0.8, chinY = mouthY * 0.5;
    let chinS = 1 - (dFromC * 0.15) / 100;
    if (chinS > 1) { chinS = 1 - (chinS - 1); if (chinS < 0.5) chinS = 0.5; }
    const faceX = mouthX * 0.3, faceY = mouthY * 0.4;
    const faceSkew = Math.cos(mouthAngle) * 5;
    const eyebrowSkew = Math.cos(mouthAngle) * 25;
    const outerEarX = Math.cos(mouthAngle) * 4;
    const outerEarY = Math.cos(mouthAngle) * 5;
    const hairX = Math.cos(mouthAngle) * 6;

    to(els.eyeL, { x: -eyeLX, y: -eyeLY }, 1);
    to(els.eyeR, { x: -eyeRX, y: -eyeRY }, 1);
    to(els.nose, { x: -noseX, y: -noseY, rotation: mouthR }, 1);
    to(els.mouth, { x: -mouthX, y: -mouthY, rotation: mouthR }, 1);
    to(els.chin, { x: -chinX, y: -chinY, scaleY: chinS }, 1);
    to(els.face, { x: -faceX, y: -faceY, skewX: -faceSkew }, 1);
    to(els.eyebrow, { x: -faceX, y: -faceY, skewX: -eyebrowSkew }, 1);
    to(els.outerEarL, { x: outerEarX, y: -outerEarY }, 1);
    to(els.outerEarR, { x: outerEarX, y: outerEarY }, 1);
    to(els.earHairL, { x: -outerEarX, y: -outerEarY }, 1);
    to(els.earHairR, { x: -outerEarX, y: outerEarY }, 1);
    to(els.hair, { x: hairX, scaleY: 1.2 }, 1);
  }

  // ─── mouth shapes ─────────────────────────────────────────────────────────
  const MOUTH_PATHS = {
    small: 'M100.2,101c-0.4,0-1.4,0-1.8,0c-2.7-0.3-5.3-1.1-8-2.5c-0.7-0.3-0.9-1.2-0.6-1.8c0.2-0.5,0.7-0.7,1.2-0.7c0.2,0,0.5,0.1,0.6,0.2c3,1.5,5.8,2.3,8.6,2.3s5.7-0.7,8.6-2.3c0.2-0.1,0.4-0.2,0.6-0.2c0.5,0,1,0.3,1.2,0.7c0.4,0.7,0.1,1.5-0.6,1.9c-2.6,1.4-5.3,2.2-7.9,2.5C101.7,101,100.5,101,100.2,101z',
    medium: 'M95,104.2c-4.5,0-8.2-3.7-8.2-8.2v-2c0-1.2,1-2.2,2.2-2.2h22c1.2,0,2.2,1,2.2,2.2v2c0,4.5-3.7,8.2-8.2,8.2H95z',
    large: 'M100 110.2c-9 0-16.2-7.3-16.2-16.2 0-2.3 1.9-4.2 4.2-4.2h24c2.3 0 4.2 1.9 4.2 4.2 0 9-7.2 16.2-16.2 16.2z',
  };

  function setMouthShape(status) {
    if (!els.mouthBG) return;
    const path = MOUTH_PATHS[status];
    els.mouthBG.setAttribute('d', path);
    if (els.mouthOutline) els.mouthOutline.setAttribute('d', path);
    if (els.mouthMaskPath) els.mouthMaskPath.setAttribute('d', path);

    if (status === 'medium') {
      to(els.tooth, { x: 0, y: 0 }, 1);
      to(els.tongue, { x: 0, y: 1 }, 1);
    } else if (status === 'large') {
      to(els.tooth, { x: 3, y: -2 }, 1);
      to(els.tongue, { y: 2 }, 1);
    } else {
      to(els.tooth, { x: 0, y: 0 }, 1);
      to(els.tongue, { x: 0, y: 0 }, 1);
    }
  }

  // ─── input handlers ───────────────────────────────────────────────────────
  function handleUsernameChange() {
    const val = usernameEl.value;
    calculateFaceMove();

    if (val.length > 0) {
      if (val.indexOf('@') !== -1) {
        mouthStatus = 'large';
        setMouthShape('large');
        to(els.eyeL, { scaleX: 0.65, scaleY: 0.65 }, 1);
        to(els.eyeR, { scaleX: 0.65, scaleY: 0.65 }, 1);
        eyeScale = 0.65;
      } else {
        mouthStatus = 'medium';
        setMouthShape('medium');
        to(els.eyeL, { scaleX: 0.85, scaleY: 0.85 }, 1);
        to(els.eyeR, { scaleX: 0.85, scaleY: 0.85 }, 1);
        eyeScale = 0.85;
      }
    } else {
      mouthStatus = 'small';
      setMouthShape('small');
      to(els.eyeL, { scaleX: 1, scaleY: 1 }, 1);
      to(els.eyeR, { scaleX: 1, scaleY: 1 }, 1);
      eyeScale = 1;
    }
  }

  function handleUsernameFocus() {
    if (!usernameEl || !svgContainer) return;
    svgCoords = getPosition(svgContainer);
    inputCoords = getPosition(usernameEl);
    screenCenter = svgCoords.x + svgContainer.offsetWidth / 2;
    scrollMax = usernameEl.scrollWidth;
    calculateFaceMove();
  }

  function handleUsernameBlur() {
    setTimeout(resetFace, 100);
  }

  function handlePasswordFocus() {
    if (!eyesCovered) coverEyes();
  }

  // safety net: any typing in the password field must keep the eyes covered
  function handlePasswordInput() {
    if (!eyesCovered) coverEyes();
  }

  function handlePasswordBlur() {
    setTimeout(() => {
      const ae = document.activeElement;
      if (eyesCovered && ae !== passwordEl && ae !== showPassEl) uncoverEyes();
    }, 150);
  }

  function handleShowPassChange() {
    if (showPassEl.checked) {
      passwordEl.type = 'text';
      to(els.twoFingers, { rotation: 30, x: -9, y: -2 }, 0.35, EASE.power2InOut);
    } else {
      passwordEl.type = 'password';
      to(els.twoFingers, { rotation: 0, x: 0, y: 0 }, 0.35, EASE.power2InOut);
    }
  }

  // ─── mock auth (same behaviour as mockApi.mockLogin) ──────────────────────
  const USERS = [
    { _id: 'u1', name: 'Ahmad Safwan',  email: 'admin@examedia.com.my',    role: 'superuser', department: 'IT', isActive: true, lastLogin: new Date().toISOString() },
    { _id: 'u2', name: 'Razif Hakim',   email: 'manager@examedia.com.my',  role: 'manager',   department: 'IT', isActive: true, lastLogin: new Date().toISOString() },
    { _id: 'u3', name: 'Faizal Nizam',  email: 'engineer@examedia.com.my', role: 'engineer',  department: 'IT', isActive: true, lastLogin: null },
    { _id: 'u4', name: 'Nurul Hidayah', email: 'hidayah@examedia.com.my',  role: 'engineer',  department: 'IT', isActive: false, lastLogin: null },
  ];

  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms === undefined ? 600 : ms));
  }

  async function mockLogin(email, password) {
    await delay();
    const user = USERS.find(u => u.email.toLowerCase() === String(email).toLowerCase());
    if (!user) throw { response: { data: { message: 'Invalid email or password' } } };
    if (!user.isActive) throw { response: { data: { message: 'Account has been deactivated' } } };
    const token = 'demo_token_' + user._id;
    return { data: { token, user } };
  }

  // ─── session view ─────────────────────────────────────────────────────────
  function showSession(user) {
    sessionName.textContent = user.name;
    sessionRole.textContent = user.role + ' \u00b7 ' + user.email;
    panel.hidden = false;
    card.classList.add('logged-in');
    usernameEl.value = '';
    passwordEl.value = '';
    setMouthShape('small');
    to(els.eyeL, { scaleX: 1, scaleY: 1 }, 1);
    to(els.eyeR, { scaleX: 1, scaleY: 1 }, 1);
  }

  function hideSession() {
    panel.hidden = true;
    card.classList.remove('logged-in');
  }

  (function restoreSession() {
    const stored = localStorage.getItem('ams_user');
    const token = localStorage.getItem('ams_token');
    if (stored && token) {
      try { showSession(JSON.parse(stored)); } catch (e) { /* ignore */ }
    }
  })();

  // ─── submit ───────────────────────────────────────────────────────────────
  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.hidden = false;
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const email = usernameEl.value.trim();
    const password = passwordEl.value;

    if (!email || !password) {
      showError('Please enter your email and password.');
      return;
    }
    showError('');
    errorEl.hidden = true;
    loading = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing In\u2026';

    try {
      const res = await mockLogin(email, password);
      const data = res.data;
      localStorage.setItem('ams_token', data.token);
      localStorage.setItem('ams_user', JSON.stringify(data.user));
      showSession(data.user);
    } catch (err) {
      const msg = (err && err.response && err.response.data && err.response.data.message) || 'Login failed. Please try again.';
      showError(msg);
    } finally {
      loading = false;
      submitBtn.disabled = false;
      submitBtn.textContent = 'Sign In';
    }
  });

  logoutBtn.addEventListener('click', function () {
    localStorage.removeItem('ams_token');
    localStorage.removeItem('ams_user');
    hideSession();
    usernameEl.focus();
  });

  // ─── wire inputs ──────────────────────────────────────────────────────────
  usernameEl.addEventListener('input', handleUsernameChange);
  usernameEl.addEventListener('focus', handleUsernameFocus);
  usernameEl.addEventListener('blur', handleUsernameBlur);
  passwordEl.addEventListener('focus', handlePasswordFocus);
  passwordEl.addEventListener('blur', handlePasswordBlur);
  passwordEl.addEventListener('input', handlePasswordInput);
  showPassEl.addEventListener('focus', handlePasswordFocus);
  showPassEl.addEventListener('change', handleShowPassChange);
  window.addEventListener('resize', function () { if (eyesCovered) { /* coords re-cache on next focus */ } });

  // keep the blink timer from leaking after unload
  window.addEventListener('beforeunload', function () {
    if (blinkTimer) clearTimeout(blinkTimer);
  });
})();
