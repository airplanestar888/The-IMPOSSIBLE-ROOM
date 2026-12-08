const PX_PER_DEG = 2.0;
const TAPE_START = -360;
const TAPE_END = 720;
const WRAP = 360;

const CARDINALS = {
  0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW',
};

export class Hud {
  constructor() {
    this.el = {
      hud: document.getElementById('hud'),
      alt: document.getElementById('tel-alt'),
      spd: document.getElementById('tel-spd'),
      hdg: document.getElementById('tel-hdg'),
      mode: document.getElementById('tel-mode'),
      fps: document.getElementById('tel-fps'),
      compassTape: document.getElementById('compass-tape'),
      compassReadout: document.getElementById('compass-readout'),
      zoneName: document.getElementById('zone-name'),
      objCount: document.getElementById('obj-count'),
      objectiveList: document.getElementById('objective-list'),
      guide: document.getElementById('guide'),
      guideMini: document.getElementById('guide-mini'),
      audioChip: document.getElementById('audio-chip'),
      toast: document.getElementById('toast-zone'),
      toastTitle: document.getElementById('toast-title'),
      toastSub: document.getElementById('toast-sub'),
      intro: document.getElementById('intro'),
      pause: document.getElementById('pause'),
      finale: document.getElementById('finale'),
      finaleZones: document.getElementById('finale-zones'),
      finaleTime: document.getElementById('finale-time'),
      loading: document.getElementById('loading'),
    };
    this.count = 0;
    this.discovered = new Set();
    this._lastTelemetry = { alt: null, spd: null, hdg: null, mode: null, fps: null };
    this._lastCompass = null;
    this._toastTimer = null;
    this._finaleTimer = null;
    this.buildCompass();
  }

  buildCompass() {
    const tape = this.el.compassTape;
    tape.textContent = '';
    tape.style.width = `${(TAPE_END - TAPE_START) * PX_PER_DEG}px`;
    tape.style.transition = 'none';
    const frag = document.createDocumentFragment();
    for (let d = TAPE_START; d <= TAPE_END; d += 5) {
      const tick = document.createElement('div');
      const cardinal = ((d % 360) + 360) % 360;
      const isCardinal = d % 90 === 0;
      const isMajor = d % 45 === 0;
      tick.className = 'comp-tick' + (isCardinal ? ' cardinal' : isMajor ? ' major' : '');
      tick.style.left = `${(d - TAPE_START) * PX_PER_DEG}px`;
      tick.style.height = isCardinal ? '12px' : isMajor ? '8px' : '4px';
      frag.appendChild(tick);
      if (isMajor) {
        const label = document.createElement('div');
        label.className = 'comp-label' + (isCardinal ? ' cardinal' : '');
        label.style.left = `${(d - TAPE_START) * PX_PER_DEG}px`;
        label.textContent = CARDINALS[cardinal] ?? String(cardinal);
        frag.appendChild(label);
      }
    }
    tape.appendChild(frag);
  }

  showHud() {
    this.el.hud.classList.remove('hidden');
    this.el.hud.setAttribute('aria-hidden', 'false');
  }

  hideHud() {
    this.el.hud.classList.add('hidden');
    this.el.hud.setAttribute('aria-hidden', 'true');
  }

  setHeading(deg) {
    const h = ((deg % 360) + 360) % 360;
    if (this._lastCompass === h) return;
    this._lastCompass = h;
    this.el.compassTape.style.transform = `translateX(${180 - (h - TAPE_START) * PX_PER_DEG}px)`;
    this.el.compassReadout.textContent = `${String(Math.round(h)).padStart(3, '0')}°`;
  }

  setTelemetry({ altitude, speed, heading, mode, fps }) {
    const alt = altitude.toFixed(1);
    if (this._lastTelemetry.alt !== alt) {
      this.el.alt.innerHTML = `${alt}<span>m</span>`;
      this._lastTelemetry.alt = alt;
    }
    const spd = speed.toFixed(1);
    if (this._lastTelemetry.spd !== spd) {
      this.el.spd.innerHTML = `${spd}<span>m/s</span>`;
      this._lastTelemetry.spd = spd;
    }
    const hdg = String(Math.round(((heading % 360) + 360) % 360)).padStart(3, '0');
    if (this._lastTelemetry.hdg !== hdg) {
      this.el.hdg.innerHTML = `${hdg}<span>°</span>`;
      this._lastTelemetry.hdg = hdg;
    }
    if (this._lastTelemetry.mode !== mode) {
      this.el.mode.textContent = mode;
      this.el.mode.style.color = mode === 'CINE' ? '#8fb4dd' : '';
      this._lastTelemetry.mode = mode;
    }
    const f = String(Math.round(fps));
    if (this._lastTelemetry.fps !== f) {
      this.el.fps.textContent = f;
      this._lastTelemetry.fps = f;
    }
    this.setHeading(heading);
  }

  setZone(name) {
    if (this.el.zoneName.textContent !== name) this.el.zoneName.textContent = name;
  }

  discover(zoneId, name, index) {
    if (this.discovered.has(zoneId)) return false;
    this.discovered.add(zoneId);
    this.count = this.discovered.size;
    this.el.objCount.textContent = String(this.count);
    const row = this.el.objectiveList.querySelector(`[data-zone="${zoneId}"]`);
    if (row) row.classList.add('found');
    this.showToast(name, index);
    return true;
  }

  showToast(name, index) {
    const toast = this.el.toast;
    this.el.toastTitle.textContent = name;
    this.el.toastSub.textContent = `${String(index).padStart(2, '0')} — SPATIAL ANOMALY CONFIRMED`;
    toast.classList.remove('show');
    // force reflow so the transition replays if a second zone is entered quickly
    void toast.offsetWidth;
    toast.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => toast.classList.remove('show'), 4600);
  }

  toggleGuide() {
    const hidden = this.el.guide.classList.toggle('hidden-guide');
    this.el.guideMini.classList.toggle('show', hidden);
  }

  setAudioMuted(muted) {
    this.el.audioChip.classList.toggle('muted', muted);
  }

  showTitle() {
    this.el.intro.classList.remove('dismiss');
    this.el.intro.classList.add('show');
  }

  hideTitle() {
    this.el.intro.classList.remove('show');
    this.el.intro.classList.add('dismiss');
  }

  showPause() {
    this.el.pause.classList.add('show');
  }

  hidePause() {
    this.el.pause.classList.remove('show');
  }

  showFinale(elapsedLabel) {
    this.el.finaleZones.textContent = `${this.count} / 3 ZONES`;
    this.el.finaleTime.textContent = elapsedLabel;
    this.el.finale.classList.add('show');
    clearTimeout(this._finaleTimer);
    this._finaleTimer = setTimeout(() => this.el.finale.classList.remove('show'), 9500);
  }

  setLoading(pct, label) {
    document.getElementById('load-bar').style.width = `${Math.round(pct)}%`;
    document.getElementById('load-pct').textContent = `${Math.round(pct)}%`;
    if (label) document.getElementById('load-stage').textContent = label;
  }

  enableEnter() {
    const btn = document.getElementById('enter');
    btn.disabled = false;
    btn.classList.add('ready');
  }

  hideLoading() {
    this.el.loading.classList.add('done');
  }
}
