import { soundFX } from '../audioEffects';

export class ArchitecturePanelManager {
  private panelEl!: HTMLElement;
  public isOpen: boolean = false;

  constructor() {
    this.createPanelElement();
  }

  private createPanelElement() {
    this.panelEl = document.createElement('div');
    this.panelEl.className = 'arch-panel-overlay hidden';
    document.getElementById('app')!.appendChild(this.panelEl);

    this.renderPanelContent();
  }

  private renderPanelContent() {
    this.panelEl.innerHTML = `
      <div class="arch-panel-container">
        <!-- Panel Header -->
        <div class="arch-panel-header">
          <div>
            <h2>🏛️ Clean Architecture & Integration System Documentation</h2>
            <p>Full ASP.NET Core 10 Integration System Architecture · Clean Architecture · Ports & Adapters · Event Bus</p>
          </div>
          <button class="btn-close-arch" id="btnCloseArchPanel">✕ Close Panel</button>
        </div>

        <!-- Navigation Tabs -->
        <nav class="arch-tabs">
          <button class="tab-btn active" data-tab="tabModules">📦 10 Modules in Order</button>
          <button class="tab-btn" data-tab="tabDiagram">🗺️ 2D Interactive Node Map</button>
          <button class="tab-btn" data-tab="tabDeps">🔗 Dependency Graph</button>
          <button class="tab-btn" data-tab="tabClean">🏛️ Clean Architecture</button>
          <button class="tab-btn" data-tab="tabConcepts">💡 12 Software Concepts</button>
        </nav>

        <!-- Panel Body Content -->
        <div class="arch-panel-body">

          <!-- TAB 1: MODULES IN ORDER -->
          <div class="tab-content active" id="tabModules">
            <p class="lead">The actual build order of the project, from the deepest (zero dependencies) to the outermost (web-facing). Each module explains what it does, why it is shaped this way, and its C# interfaces.</p>

            <!-- Module 1 -->
            <div class="mod" style="--mc:#2FD4C4">
              <div class="mod-head">
                <div class="mod-num">1</div>
                <h3>Platform.Contracts — Contracts (Domain / Ports)</h3>
                <span class="mod-path">src/Platform.Contracts</span>
              </div>
              <div class="mod-body">
                <p><b>What it does:</b> The core of the system. Holds the <b>DTOs (Records)</b> and the interfaces everything else depends on: <code>IPaymentProvider</code>, <code>IShippingProvider</code>, <code>IEventBus</code>.</p>
                <pre><code>public interface IPaymentProvider
{
    Task&lt;PaymentIntentResult&gt; CreatePaymentIntentAsync(
        PaymentIntentRequest request, CancellationToken ct = default);
    Task&lt;PaymentIntentResult&gt; CaptureAsync(string paymentId, CancellationToken ct = default);
    Task&lt;PaymentIntentResult&gt; RefundAsync(string paymentId, decimal amount, CancellationToken ct = default);
}</code></pre>
                <p><b>Why:</b> This layer <b>knows nothing about HTTP, DHL, the bank, or databases</b>. It defines the <b>ports</b> without specifying implementation details.</p>
                <div class="mod-tags">
                  <span class="tag">Domain Layer</span><span class="tag">Ports</span><span class="tag">Records</span><span class="tag concept">Dependencies: ZERO</span>
                </div>
              </div>
            </div>

            <!-- Module 2 -->
            <div class="mod" style="--mc:#B197FC">
              <div class="mod-head">
                <div class="mod-num">2</div>
                <h3>HmacSigner — Request Signing (Security)</h3>
                <span class="mod-path">src/Platform.Integration/Security/HmacSigner.cs</span>
              </div>
              <div class="mod-body">
                <p><b>What it does:</b> Generates and verifies <code>HMAC-SHA256</code> signatures for JSON payloads — cryptographic proof of request authenticity.</p>
                <pre><code>// Signing & Verification with constant-time comparison (guards against timing attacks):
CryptographicOperations.FixedTimeEquals(
    SHA256.HashData(Encoding.UTF8.GetBytes(a)),
    SHA256.HashData(Encoding.UTF8.GetBytes(b))
);</code></pre>
                <p><b>Why:</b> In financial systems, trust is built on proof. Bank calls carry <code>X-Signature</code>, and inbound DHL webhooks are rejected unless signatures match.</p>
                <div class="mod-tags">
                  <span class="tag">Security</span><span class="tag">HMAC-SHA256</span><span class="tag concept">Dependencies: BCL only</span>
                </div>
              </div>
            </div>

            <!-- Module 3 -->
            <div class="mod" style="--mc:#FFA94D">
              <div class="mod-head">
                <div class="mod-num">3</div>
                <h3>DhlOptions / BankOptions — Integration Configuration</h3>
                <span class="mod-path">src/Platform.Integration/{Shipping,Payments}/*Options.cs</span>
              </div>
              <div class="mod-body">
                <p><b>What it does:</b> Strongly-typed POCO classes bound from configuration via <code>IOptions&lt;T&gt;</code>: base addresses, API keys, secrets, account IDs.</p>
                <pre><code>"Integration": {
  "Shipping": { "Provider": "Fake", "Dhl": { "BaseAddress": "https://api-eu.dhl.com", "ApiKey": "…" } },
  "Payment":  { "Provider": "Fake", "Bank":  { "BaseAddress": "https://bank.example.com", "HmacKey": "…" } }
}</code></pre>
                <p><b>Why:</b> Separates config from code so identical binaries run across Dev/Staging/Prod.</p>
                <div class="mod-tags"><span class="tag">Configuration</span><span class="tag">IOptions</span></div>
              </div>
            </div>

            <!-- Module 4 -->
            <div class="mod" style="--mc:#B197FC">
              <div class="mod-head">
                <div class="mod-num">4</div>
                <h3>BankPaymentProvider — Bank Adapter (Primary Financial Gate)</h3>
                <span class="mod-path">src/Platform.Integration/Payments/BankPaymentProvider.cs</span>
              </div>
              <div class="mod-body">
                <p><b>What it does:</b> Implements <code>IPaymentProvider</code> and translates domain calls into bank HTTP requests via <code>HttpClientFactory</code> with three key headers:</p>
                <pre><code>request.Headers.Add("Idempotency-Key", idempotencyKey);   // ← Bank executes ONCE
request.Headers.Add("X-Client-Id", _options.ClientId);      // ← Identity proof
request.Headers.Add("X-Signature", HmacSigner.HeaderValue(body, _options.HmacKey)); // ← Cryptographic proof</code></pre>
                <p><b>Why:</b> Enforces the Payment Intent rule — every payment has a unique <code>paymentId</code> as idempotency key so retried calls never double-charge.</p>
                <div class="mod-tags"><span class="tag">Adapter</span><span class="tag">Idempotency</span><span class="tag">HMAC</span></div>
              </div>
            </div>

            <!-- Module 5 -->
            <div class="mod" style="--mc:#FFA94D">
              <div class="mod-head">
                <div class="mod-num">5</div>
                <h3>DhlShippingProvider — DHL Adapter</h3>
                <span class="mod-path">src/Platform.Integration/Shipping/DhlShippingProvider.cs</span>
              </div>
              <div class="mod-body">
                <p><b>What it does:</b> Implements <code>IShippingProvider</code> via DHL official API: shipment creation (<code>POST /shipments</code> with OAuth2 <code>client_credentials</code>) and tracking.</p>
                <p><b>Why:</b> Our domain knows nothing about DHL; it only knows <code>IShippingProvider</code> (Open/Closed Principle).</p>
                <div class="mod-tags"><span class="tag">Adapter</span><span class="tag">OAuth2</span><span class="tag">IHttpClientFactory</span></div>
              </div>
            </div>

            <!-- Module 6 -->
            <div class="mod" style="--mc:#63E6A0">
              <div class="mod-head">
                <div class="mod-num">6</div>
                <h3>FakeProviders — Fake Test Doubles</h3>
                <span class="mod-path">src/Platform.Integration/FakeProviders.cs</span>
              </div>
              <div class="mod-body">
                <p><b>What it does:</b> In-memory implementations that mimic bank and DHL behavior including idempotency dictionaries and tracking number generation.</p>
                <pre><code>var result = _processed.GetOrAdd(request.PaymentId, _ =>
    new PaymentIntentResult(request.PaymentId, "AUTHORIZED", $"BANK-REF-{request.PaymentId}", null));</code></pre>
                <p><b>Why:</b> Enables full execution without external network dependencies (Liskov Substitution Principle).</p>
                <div class="mod-tags"><span class="tag">Test Double</span><span class="tag">Fake</span><span class="tag">LSP</span></div>
              </div>
            </div>

            <!-- Module 7 -->
            <div class="mod" style="--mc:#FFD43B">
              <div class="mod-head">
                <div class="mod-num">7</div>
                <h3>InMemoryEventBus + EventConsumerService — Event Bus</h3>
                <span class="mod-path">src/Platform.Integration/Events/*</span>
              </div>
              <div class="mod-body">
                <p><b>What it does:</b> Uses <code>System.Threading.Channels</code> as internal transport. <code>EventConsumerService</code> dispatches events to Accounting, Notification, and Analytics consumers in parallel.</p>
                <div class="mod-tags"><span class="tag">Event-Driven</span><span class="tag">Pub/Sub</span><span class="tag">Channels</span></div>
              </div>
            </div>

            <!-- Module 8 -->
            <div class="mod" style="--mc:#4DABF7">
              <div class="mod-head">
                <div class="mod-num">8</div>
                <h3>DependencyInjection — Composition Root</h3>
                <span class="mod-path">src/Platform.Integration/DependencyInjection.cs</span>
              </div>
              <div class="mod-body">
                <p><b>What it does:</b> Registers options, resilient <code>HttpClient</code> instances with <code>AddStandardResilienceHandler()</code> (Retries + Circuit Breaker + Timeout), and selects active adapters based on config.</p>
                <div class="mod-tags"><span class="tag">DI</span><span class="tag">Composition Root</span><span class="tag">Strategy</span><span class="tag">Resilience</span></div>
              </div>
            </div>

            <!-- Module 9 -->
            <div class="mod" style="--mc:#FF6B6B">
              <div class="mod-head">
                <div class="mod-num">9</div>
                <h3>Program.cs — Endpoints + Webhook (Presentation)</h3>
                <span class="mod-path">src/Platform.Api/Program.cs</span>
              </div>
              <div class="mod-body">
                <p><b>What it does:</b> Minimal APIs exposing <code>/api/payments/intents</code>, <code>/api/shipping/shipments</code>, and DHL webhook with zero-trust HMAC signature checks.</p>
                <div class="mod-tags"><span class="tag">Presentation</span><span class="tag">Minimal APIs</span><span class="tag">Webhook</span></div>
              </div>
            </div>

            <!-- Module 10 -->
            <div class="mod" style="--mc:#63E6A0">
              <div class="mod-head">
                <div class="mod-num">10</div>
                <h3>Tests — Unit Tests</h3>
                <span class="mod-path">tests/Platform.Integration.Tests</span>
              </div>
              <div class="mod-body">
                <p><b>What it does:</b> xUnit test suite covering HmacSigner and Idempotency guarantees in isolation.</p>
                <div class="mod-tags"><span class="tag">xUnit</span><span class="tag">Testability</span></div>
              </div>
            </div>
          </div>

          <!-- TAB 2: 2D INTERACTIVE NODE MAP -->
          <div class="tab-content" id="tabDiagram">
            <p class="lead">Interactive 2D Architecture Node Map — matches the exact node flow from the source simulator HTML:</p>
            <div class="node-map-wrap">
              <div class="node-item" style="border-color:#2FD4C4">📱 Client App<br><small>Angular Browser</small></div>
              <div class="arrow-right">➔</div>
              <div class="node-item" style="border-color:#4DABF7">🛡️ API / Program.cs<br><small>Endpoints + Webhook</small></div>
              <div class="arrow-right">➔</div>
              <div class="node-item" style="border-color:#2FD4C4">🧾 Payment Service<br><small>intents · capture</small></div>
              <div class="arrow-right">➔</div>
              <div class="node-item" style="border-color:#B197FC">🏦 Bank Adapter<br><small>Idempotency + HMAC</small></div>
            </div>

            <div class="node-map-wrap" style="margin-top:20px;">
              <div class="node-item" style="border-color:#FFD43B">📡 Event Bus<br><small>Channels ⇄ Broker</small></div>
              <div class="arrow-right">➔</div>
              <div style="display:flex; flex-direction:column; gap:8px;">
                <div class="node-item" style="border-color:#B197FC">📒 Accounting<br><small>Double-Entry</small></div>
                <div class="node-item" style="border-color:#63E6A0">🔔 Notification<br><small>SMS · Email</small></div>
                <div class="node-item" style="border-color:#4DABF7">📊 Analytics<br><small>Metrics · Telemetry</small></div>
              </div>
            </div>

            <div class="node-map-wrap" style="margin-top:20px;">
              <div class="node-item" style="border-color:#FFA94D">🚚 Shipping Service<br><small>IShippingProvider</small></div>
              <div class="arrow-right">➔</div>
              <div class="node-item" style="border-color:#FFA94D">🌐 DHL Adapter<br><small>CreateShipment</small></div>
              <div class="arrow-right">➔</div>
              <div class="node-item" style="border-color:#FFA94D">📦 DHL External<br><small>developer.dhl.com</small></div>
            </div>
          </div>

          <!-- TAB 3: DEPENDENCY GRAPH -->
          <div class="tab-content" id="tabDeps">
            <p class="lead">Rule #1 of Clean Architecture: <b>All dependencies point inward</b> toward Contracts, which depends on nothing.</p>

            <div class="layers-box">
              <div class="layer-item" style="border-color:#FFA94D">
                <b>🌐 Platform.Api — Presentation</b>
                <p>Endpoints · Webhooks · DI registration</p>
              </div>
              <div class="down-arrow">▼</div>
              <div class="layer-item" style="border-color:#4DABF7">
                <b>🔌 Platform.Integration — Infrastructure</b>
                <p>DhlShippingProvider · BankPaymentProvider · HmacSigner · EventBus · Fakes</p>
              </div>
              <div class="down-arrow">▼</div>
              <div class="layer-item" style="border-color:#2FD4C4">
                <b>📦 Platform.Contracts — Domain (Contracts)</b>
                <p>IPaymentProvider · IShippingProvider · IEventBus · Records (Zero dependencies)</p>
              </div>
            </div>

            <table class="arch-table">
              <thead>
                <tr><th>Module</th><th>Depends On</th><th>Does NOT Depend On</th><th>Concept</th></tr>
              </thead>
              <tbody>
                <tr><td><code>Platform.Contracts</code></td><td>— (Zero)</td><td>Everything</td><td>Deepest Domain Core</td></tr>
                <tr><td><code>Platform.Integration</code></td><td><code>Contracts</code> + Options</td><td><code>Api</code>, Real Network</td><td>Infrastructure via DIP</td></tr>
                <tr><td><code>Platform.Api</code></td><td><code>Contracts</code> + <code>Integration</code></td><td>Bank/DHL Details</td><td>Thin Presentation</td></tr>
                <tr><td><code>Tests</code></td><td><code>Contracts</code> + <code>Integration</code></td><td>External Servers</td><td>Testability via DIP</td></tr>
              </tbody>
            </table>
          </div>

          <!-- TAB 4: CLEAN ARCHITECTURE -->
          <div class="tab-content" id="tabClean">
            <div class="onion-graphic">
              <div class="ring-3">Presentation (Platform.Api)
                <div class="ring-2">Infrastructure (Platform.Integration)
                  <div class="ring-1">Domain Core (Platform.Contracts)</div>
                </div>
              </div>
            </div>

            <div class="grid-2col">
              <div class="card-item">
                <h4>1) The Dependency Rule</h4>
                <p>Dependencies point <b>only inward</b>. Domain core never imports outer infrastructure.</p>
              </div>
              <div class="card-item">
                <h4>2) Dependency Inversion (DIP)</h4>
                <p>High-level modules depend on abstractions (<code>IPaymentProvider</code>), injected at runtime.</p>
              </div>
              <div class="card-item">
                <h4>3) Ports &amp; Adapters</h4>
                <p>Core defines ports; adapters bridge HTTP, Bank APIs, or Fakes without altering business logic.</p>
              </div>
              <div class="card-item">
                <h4>4) Single Responsibility (SRP)</h4>
                <p>Each module has one clear reason to change: security, configuration, or adapter schema.</p>
              </div>
              <div class="card-item">
                <h4>5) Open/Closed (OCP)</h4>
                <p>Open for extension, closed for modification: adding FedEx requires a new adapter class + 1 DI line.</p>
              </div>
              <div class="card-item">
                <h4>6) Separation of Concerns (SoC)</h4>
                <p>Security (<code>HmacSigner</code>) separated from transport (<code>HttpClient</code>) and endpoints.</p>
              </div>
            </div>
          </div>

          <!-- TAB 5: SOFTWARE CONCEPTS GRID -->
          <div class="tab-content" id="tabConcepts">
            <div class="grid-3col">
              <div class="card-concept" style="border-top-color:#2FD4C4">
                <h4>🔁 Idempotency</h4>
                <p>Re-executing an operation produces identical results without double-charging (<code>Idempotency-Key</code> header).</p>
              </div>
              <div class="card-concept" style="border-top-color:#FF6B6B">
                <h4>⚡ Circuit Breaker</h4>
                <p>Prevents cascading failures when 3rd parties drop (OPEN → HALF-OPEN → CLOSED via Resilience Handler).</p>
              </div>
              <div class="card-concept" style="border-top-color:#4DABF7">
                <h4>⏱️ Timeout + Retry</h4>
                <p>Exponential backoff retries paired with strict request timeout budgets.</p>
              </div>
              <div class="card-concept" style="border-top-color:#FFD43B">
                <h4>📨 Event-Driven (Pub/Sub)</h4>
                <p>Asynchronous event publishing; Accounting, Notification, and Analytics consume events independently.</p>
              </div>
              <div class="card-concept" style="border-top-color:#B197FC">
                <h4>🗄️ Outbox Pattern</h4>
                <p>Guarantees atomic event publishing alongside database transactions.</p>
              </div>
              <div class="card-concept" style="border-top-color:#63E6A0">
                <h4>🎭 Strategy Pattern</h4>
                <p>Runtime selection of active providers (Fake vs Real Bank/DHL) configured via DI.</p>
              </div>
              <div class="card-concept" style="border-top-color:#FFA94D">
                <h4>🧩 Adapter Pattern</h4>
                <p>Converts 3rd-party REST interfaces into unified internal contracts.</p>
              </div>
              <div class="card-concept" style="border-top-color:#2FD4C4">
                <h4>🧪 Test Doubles (Fakes)</h4>
                <p>In-memory fakes enabling full execution in local test environments.</p>
              </div>
              <div class="card-concept" style="border-top-color:#4DABF7">
                <h4>🛠️ Composition Root</h4>
                <p>Single registration entry point wiring dependencies (<code>AddPlatformIntegration()</code>).</p>
              </div>
              <div class="card-concept" style="border-top-color:#FFD43B">
                <h4>🔐 Least Privilege</h4>
                <p>Scoped API access tokens ensuring adapters hold minimal required permissions.</p>
              </div>
              <div class="card-concept" style="border-top-color:#B197FC">
                <h4>🧾 Immutability</h4>
                <p>Financial records implemented using C# init-only Records.</p>
              </div>
              <div class="card-concept" style="border-top-color:#63E6A0">
                <h4>🎯 Single Source of Truth</h4>
                <p>Ledger entries form fundamental financial truth, from which account balances derive.</p>
              </div>
            </div>
          </div>

        </div>
      </div>
    `;

    this.bindEvents();
  }

  private bindEvents() {
    document.getElementById('btnCloseArchPanel')?.addEventListener('click', () => {
      this.closePanel();
    });

    const tabBtns = this.panelEl.querySelectorAll('.tab-btn');
    const tabContents = this.panelEl.querySelectorAll('.tab-content');

    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        soundFX.playClick();
        tabBtns.forEach((b) => b.classList.remove('active'));
        tabContents.forEach((c) => c.classList.remove('active'));

        btn.classList.add('active');
        const targetId = btn.getAttribute('data-tab')!;
        document.getElementById(targetId)?.classList.add('active');
      });
    });
  }

  public openPanel() {
    soundFX.playClick();
    this.panelEl.classList.remove('hidden');
    this.isOpen = true;
  }

  public closePanel() {
    this.panelEl.classList.add('hidden');
    this.isOpen = false;
  }
}
