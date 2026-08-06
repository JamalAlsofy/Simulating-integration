import { PacketSimulator, type LogEntry } from '../packetSimulator';
import { soundFX } from '../audioEffects';

export class HUDManager {
  private simulator: PacketSimulator;
  private onCameraPreset: (preset: 'overview' | 'focus' | 'free') => void;
  private onOpenArchitecturePanel: () => void;
  private onThemeChange: (theme: 'night' | 'sunset' | 'matrix') => void;

  private statusTextEl!: HTMLElement;
  private spinnerEl!: HTMLElement;
  private logContainerEl!: HTMLElement;

  constructor(
    simulator: PacketSimulator,
    onCameraPreset: (preset: 'overview' | 'focus' | 'free') => void,
    onOpenArchitecturePanel: () => void,
    onThemeChange: (theme: 'night' | 'sunset' | 'matrix') => void
  ) {
    this.simulator = simulator;
    this.onCameraPreset = onCameraPreset;
    this.onOpenArchitecturePanel = onOpenArchitecturePanel;
    this.onThemeChange = onThemeChange;

    this.renderHUD();
  }

  private renderHUD() {
    const app = document.getElementById('app')!;

    const hudHtml = `
      <!-- Top HUD Header -->
      <header class="hud-header">
        <div class="hud-header-title">
          <h1>🧩 ASP.NET Core 10 Integration <span>GTA 3D Simulator</span></h1>
          <div class="pill-row">
            <span class="pill">🟢 <b>Build ✅</b> 0 errors</span>
            <span class="pill">🧪 <b>Tests ✅</b> 4/4</span>
            <span class="pill">🏃 <b>Run ✅</b> Idempotency + Webhook</span>
            <span class="pill">🔌 <b>3rd-Party:</b> DHL API · Bank API</span>
          </div>
        </div>

        <div class="hud-header-actions">
          <!-- Theme Switcher -->
          <div class="seg-group">
            <span class="seg-label">Theme:</span>
            <div class="seg" id="segTheme">
              <button data-theme="night" class="active">🌌 Night</button>
              <button data-theme="sunset">🌅 Sunset</button>
              <button data-theme="matrix">🟢 Matrix</button>
            </div>
          </div>

          <button class="btn-arch" id="btnOpenArch">
            <span>📖 Architecture Docs & Diagrams</span>
          </button>
          <button class="btn-icon" id="btnAudioToggle" title="Toggle Sound FX">
            🔊 Sound: ON
          </button>
        </div>
      </header>

      <!-- Bottom Cyber Dock (Scenario Controls & Terminal Log) -->
      <div class="hud-bottom-dock">
        <!-- Control Toolbar -->
        <div class="sim-toolbar">
          <button class="btn primary" id="btnRun">▶ Run Full Purchase</button>
          <button class="btn warn" id="btnIdem">🔁 Duplicate Payment (Idempotency)</button>
          <button class="btn danger" id="btnBrk">🚫 DHL Outage (Circuit Breaker)</button>
          <button class="btn" id="btnHook">✉️ Webhook Wrong Signature</button>
          <button class="btn" id="btnClear">🧹 Clear Log</button>

          <div style="flex:1"></div>

          <!-- Camera View Switcher -->
          <div class="seg-group">
            <span class="seg-label">Camera:</span>
            <div class="seg" id="segCam">
              <button data-cam="overview" class="active">🏙️ City</button>
              <button data-cam="focus">🎯 Active</button>
              <button data-cam="free">🎥 Free</button>
            </div>
          </div>

          <!-- Provider Switcher -->
          <div class="seg-group">
            <span class="seg-label">Provider:</span>
            <div class="seg" id="segProvider">
              <button data-mode="fake" class="active">Fake (demo)</button>
              <button data-mode="real">Real (Bank/DHL)</button>
            </div>
          </div>
        </div>

        <!-- Status Indicator Bar -->
        <div class="sim-status-bar">
          <span class="spinner" id="hudSpinner"></span>
          <span id="hudStatus">Ready — Pick a purchase scenario to trigger 3D data packet flow.</span>
        </div>

        <!-- Live Terminal Log -->
        <div class="sim-log" id="hudLog"></div>
      </div>
    `;

    const hudWrapper = document.createElement('div');
    hudWrapper.className = 'hud-container';
    hudWrapper.innerHTML = hudHtml;
    app.appendChild(hudWrapper);

    this.statusTextEl = document.getElementById('hudStatus')!;
    this.spinnerEl = document.getElementById('hudSpinner')!;
    this.logContainerEl = document.getElementById('hudLog')!;

    this.bindEvents();
  }

  private bindEvents() {
    // Scenario Buttons
    document.getElementById('btnRun')?.addEventListener('click', () => {
      soundFX.playClick();
      this.simulator.runFullPurchase();
    });

    document.getElementById('btnIdem')?.addEventListener('click', () => {
      soundFX.playClick();
      this.simulator.runDuplicatePayment();
    });

    document.getElementById('btnBrk')?.addEventListener('click', () => {
      soundFX.playClick();
      this.simulator.runCircuitBreaker();
    });

    document.getElementById('btnHook')?.addEventListener('click', () => {
      soundFX.playClick();
      this.simulator.runBadWebhookSignature();
    });

    document.getElementById('btnClear')?.addEventListener('click', () => {
      soundFX.playClick();
      this.simulator.clearLogs();
      this.logContainerEl.innerHTML = '';
    });

    document.getElementById('btnOpenArch')?.addEventListener('click', () => {
      soundFX.playClick();
      this.onOpenArchitecturePanel();
    });

    // Sound toggle
    const audioBtn = document.getElementById('btnAudioToggle')!;
    audioBtn.addEventListener('click', () => {
      const isSoundOn = soundFX.toggleSound();
      audioBtn.textContent = isSoundOn ? '🔊 Sound: ON' : '🔇 Sound: OFF';
    });

    // Theme Switcher
    const themeBtns = document.querySelectorAll('#segTheme button');
    themeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.playClick();
        themeBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const theme = btn.getAttribute('data-theme') as 'night' | 'sunset' | 'matrix';
        this.onThemeChange(theme);
      });
    });

    // Camera view switcher
    const camBtns = document.querySelectorAll('#segCam button');
    camBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.playClick();
        camBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const preset = btn.getAttribute('data-cam') as 'overview' | 'focus' | 'free';
        this.onCameraPreset(preset);
      });
    });

    // Provider switcher
    const provBtns = document.querySelectorAll('#segProvider button');
    provBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.playClick();
        provBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.getAttribute('data-mode') as 'fake' | 'real';
        this.simulator.mode = mode;
        this.simulator.log('sys', `🔄 Switched provider mode to: ${mode === 'real' ? 'Real (Bank/DHL REST APIs)' : 'Fake (In-Memory Fakes)'}`);
      });
    });
  }

  public updateStatus(msg: string, isSpinner: boolean) {
    this.statusTextEl.textContent = msg;
    if (isSpinner) {
      this.spinnerEl.classList.add('on');
    } else {
      this.spinnerEl.classList.remove('on');
    }
  }

  public appendLog(entry: LogEntry) {
    const d = document.createElement('div');
    d.className = 'log-line';
    d.innerHTML = `
      <span class="lt">${entry.time}</span>
      <span class="lv ${entry.level}">${entry.level}</span>
      <span class="lm">${entry.message}</span>
    `;
    this.logContainerEl.appendChild(d);
    this.logContainerEl.scrollTop = this.logContainerEl.scrollHeight;
  }
}
