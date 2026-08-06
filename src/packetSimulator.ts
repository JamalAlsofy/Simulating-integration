import { DataCorridors } from './dataCorridors';
import { soundFX } from './audioEffects';

export interface LogEntry {
  id: number;
  time: string;
  level: 'info' | 'sys' | 'ok' | 'warn' | 'err' | 'bank' | 'ship';
  message: string;
}

export class PacketSimulator {
  private corridors: DataCorridors;
  public logs: LogEntry[] = [];
  public mode: 'fake' | 'real' = 'fake';
  public isRunning: boolean = false;
  private logIdCounter: number = 0;

  private onLogAdded?: (entry: LogEntry) => void;
  private onStepActive?: (nodeId: string, color: string) => void;
  private onStatusChange?: (statusText: string, isSpinner: boolean) => void;

  constructor(
    corridors: DataCorridors,
    callbacks?: {
      onLogAdded?: (entry: LogEntry) => void;
      onStepActive?: (nodeId: string, color: string) => void;
      onStatusChange?: (statusText: string, isSpinner: boolean) => void;
    }
  ) {
    this.corridors = corridors;
    if (callbacks) {
      this.onLogAdded = callbacks.onLogAdded;
      this.onStepActive = callbacks.onStepActive;
      this.onStatusChange = callbacks.onStatusChange;
    }
  }

  private getTime(): string {
    return new Date().toLocaleTimeString('en-GB', { hour12: false });
  }

  public log(level: LogEntry['level'], message: string) {
    const entry: LogEntry = {
      id: ++this.logIdCounter,
      time: this.getTime(),
      level,
      message
    };
    this.logs.push(entry);
    if (this.onLogAdded) this.onLogAdded(entry);
  }

  public clearLogs() {
    this.logs = [];
    if (this.onStatusChange) this.onStatusChange('Log cleared.', false);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }

  private async executeStep(
    fromId: string,
    toId: string,
    msg: string,
    level: LogEntry['level'],
    colorHex: string = '#2FD4C4',
    waitMs: number = 750
  ) {
    if (this.onStepActive) this.onStepActive(toId, colorHex);
    if (this.onStatusChange) this.onStatusChange(msg, true);
    this.log(level, msg);

    soundFX.playPacketSend(colorHex);

    return new Promise<void>((resolve) => {
      this.corridors.sendPacket(fromId, toId, colorHex, waitMs, async () => {
        await this.delay(waitMs);
        resolve();
      });
    });
  }

  // Scenario 1: ▶ Run Full Purchase
  public async runFullPurchase() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.clearLogs();

    const bankMsg = this.mode === 'real'
      ? '🏦 BankPaymentProvider: injects Idempotency-Key + HMAC-SHA256 signature → calls real bank endpoint'
      : '🏦 [FAKE] FakeBankPaymentProvider: simulates charging 110 YER (idempotent entry)';

    const dhlMsg = this.mode === 'real'
      ? '🌐 DhlShippingProvider: POST /shipments via OAuth2 client_credentials'
      : '🌐 [FAKE] FakeShippingProvider: generates tracking number ABC123456';

    try {
      await this.executeStep('app', 'api', '📱 User clicks "Buy" — POST /api/payments/intents', 'info', '#2FD4C4');
      await this.executeStep('api', 'pay', '🛡️ API Gateway: WAF + JWT validation → routes to Payment Service', 'sys', '#4DABF7');
      await this.executeStep('pay', 'bank', 'Receipt: Payment Service creates PaymentIntent { paymentId: PAY-2026-000001, amount: 110, YER }', 'info', '#2FD4C4');
      await this.executeStep('bank', 'pay', bankMsg, 'bank', '#B197FC');

      soundFX.playBankSuccess();
      await this.executeStep('pay', 'bus', '✅ Bank returned AUTHORIZED — PaymentCompleted event published to Event Bus', 'ok', '#63E6A0');

      // Parallel Event Dispatch to Consumers
      this.log('ok', '📒 Accounting: double entry — Debit Customer 110 / Credit Merchant 100 + Shipping 10');
      this.log('ok', '🔔 Notification: sending "Payment successful" to customer');
      this.log('ok', '📊 Analytics: updating payments.completed metric');

      await this.executeStep('bus', 'ship', '📦 Event Bus emits shipment creation command (ShipmentCreated)', 'sys', '#FFD43B');
      await this.executeStep('ship', 'dhl', '🚚 Shipping Service calls IShippingProvider (injected via DI Strategy)', 'info', '#FFA94D');
      await this.executeStep('dhl', 'ext', dhlMsg, 'ship', '#FFA94D');
      await this.executeStep('ext', 'bus', '🔁 Webhook from DHL (TrackingUpdated) — valid HMAC signature → event published', 'ok', '#FFD43B');

      this.log('ok', '🔔 Notification: "Your shipment is on the way!"');
      this.log('ok', '✅ Full Purchase Scenario completed successfully!');
      if (this.onStatusChange) this.onStatusChange('✅ Full Purchase completed.', false);
    } catch (err) {
      this.log('err', '❌ Scenario interrupted.');
    } finally {
      this.isRunning = false;
    }
  }

  // Scenario 2: 🔁 Duplicate Payment (Idempotency)
  public async runDuplicatePayment() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.clearLogs();

    const bankResult = this.mode === 'real'
      ? '🏦 Bank noticed duplicated Idempotency-Key → returned previous authorization with NO new charge'
      : '🏦 [FAKE] Same key in dictionary → GetOrAdd returned stored reference ID';

    try {
      this.log('warn', '⚠️ Internet connection dropped after clicking "Buy" — client retried with same paymentId');
      await this.executeStep('app', 'api', '🔁 Second request: POST /api/payments/intents — PaymentId: PAY-2026-000001', 'warn', '#FFD43B');
      await this.executeStep('api', 'pay', '🧾 Payment Service reuses existing PaymentIntent key', 'info', '#2FD4C4');
      await this.executeStep('pay', 'bank', bankResult, 'bank', '#B197FC');

      soundFX.playBankSuccess();
      this.log('ok', '✅ Result: 110 YER charged EXACTLY ONCE — NOT 110 + 110 = 220 YER!');
      this.log('warn', 'ℹ️ No duplicate event published — published on first authorization only.');
      if (this.onStatusChange) this.onStatusChange('✅ Idempotency test passed.', false);
    } finally {
      this.isRunning = false;
    }
  }

  // Scenario 3: 🚫 DHL Outage (Circuit Breaker)
  public async runCircuitBreaker() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.clearLogs();

    try {
      await this.executeStep('ship', 'dhl', '🚚 Shipping Service attempts shipment creation via IShippingProvider...', 'info', '#FFA94D');

      soundFX.playCircuitBreak();
      this.log('err', '🌐 DHL unavailable — attempt 1/3: Timeout (5000ms)');
      await this.delay(400);
      this.log('err', '🌐 DHL unavailable — attempt 2/3: Timeout (5000ms)');
      await this.delay(400);
      this.log('err', '🌐 DHL unavailable — attempt 3/3: Timeout (5000ms)');
      await this.delay(400);

      this.log('err', '🚫 Circuit Breaker: OPEN — requests to DHL suspended for BreakDuration');
      this.log('warn', '⏱️ Fast-Fail: API returns 503 in 2ms without touching network — system protected from cascading collapse');
      this.log('info', '🔁 Cooldown phase: HALF-OPEN state will probe DHL after duration expires');

      if (this.onStatusChange) this.onStatusChange('🚫 Circuit Breaker OPEN — Fast Fail 503', false);
    } finally {
      this.isRunning = false;
    }
  }

  // Scenario 4: ✉️ Webhook with Wrong Signature
  public async runBadWebhookSignature() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.clearLogs();

    try {
      this.log('info', '📥 DHL sends Webhook event: TrackingUpdated');
      await this.executeStep('ext', 'api', '✉️ Request reached /api/webhooks/dhl-tracking — reading X-DHL-Signature header', 'sys', '#4DABF7');

      soundFX.playSignatureError();
      this.log('err', '❌ HMAC Signature mismatch (sha256=deadbeef...) → 401 Unauthorized');
      this.log('err', '🚫 Zero Trust Enforcement: event rejected BEFORE reaching Event Bus');

      if (this.onStatusChange) this.onStatusChange('❌ 401 Unauthorized — Bad Signature', false);
    } finally {
      this.isRunning = false;
    }
  }
}
