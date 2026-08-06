import * as THREE from 'three';

export interface BuildingNodeData {
  id: string;
  name: string;
  sub: string;
  codePath: string;
  moduleIndex?: number;
  icon: string;
  color: string;
  accentColor: string;
  pos: THREE.Vector3;
  size: { width: number; height: number; depth: number };
  description: string;
  why: string;
  csharpCode: string;
  tags: string[];
  httpHeaders?: Record<string, string>;
  samplePayload?: object;
}

export interface LinkData {
  from: string;
  to: string;
  label: string;
  dashed?: boolean;
}

export const BUILDING_NODES: Record<string, BuildingNodeData> = {
  app: {
    id: 'app',
    name: 'Client App',
    sub: 'Angular · Browser / Mobile UI',
    codePath: 'src/app/voxel/journey-story.ts',
    icon: '📱',
    color: '#2FD4C4',
    accentColor: '#17C0AB',
    pos: new THREE.Vector3(-45, 0, -35),
    size: { width: 10, height: 28, depth: 10 },
    description: 'The front-end client interface built with Angular & Three.js. Initiates purchase requests and displays real-time status to the user.',
    why: 'Client holds zero secrets (no API keys or HMAC secrets). Only communicates with the API Gateway via secure HTTP endpoints.',
    csharpCode: `// Angular Client triggering purchase
this.http.post<PaymentResult>('/api/payments/intents', {
  paymentId: 'PAY-2026-000001',
  amount: 110.0,
  currency: 'YER'
}).subscribe(res => console.log('Payment Authorized:', res));`,
    tags: ['Presentation', 'Angular', 'Three.js', 'Client UI'],
    httpHeaders: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'User-Agent': 'Angular-VoxelSim/1.0'
    },
    samplePayload: {
      paymentId: 'PAY-2026-000001',
      amount: 110.0,
      currency: 'YER',
      customerId: 'CUST-88392'
    }
  },

  api: {
    id: 'api',
    name: 'API Gateway / Program.cs',
    sub: 'Minimal APIs + Webhook Verification',
    codePath: 'src/Platform.Api/Program.cs',
    moduleIndex: 9,
    icon: '🛡️',
    color: '#4DABF7',
    accentColor: '#1C7ED6',
    pos: new THREE.Vector3(-20, 0, -35),
    size: { width: 12, height: 35, depth: 12 },
    description: 'The single presentation entry point for all incoming HTTP traffic and external Webhooks.',
    why: 'Enforces security, WAF rules, and HMAC signature verification BEFORE events reach the Event Bus. Zero trust policy.',
    csharpCode: `app.MapPost("/api/webhooks/dhl-tracking", async (HttpRequest http,
    IOptions<DhlOptions> dhlOptions, IEventBus bus, CancellationToken ct) =>
{
    var raw = await new StreamReader(http.Body).ReadToEndAsync(ct);
    if (!HmacSigner.Verify(dhlOptions.Value.WebhookSecret, raw,
                           http.Headers["X-DHL-Signature"].FirstOrDefault()))
        return Results.Unauthorized(); // 401 on bad signature

    await bus.PublishAsync(new IntegrationEvent("TrackingUpdated", raw, DateTimeOffset.UtcNow), ct);
    return Results.Ok(new { received = true });
});`,
    tags: ['Presentation', 'Minimal APIs', 'Webhook', 'Security'],
    httpHeaders: {
      'Host': 'api.platform.internal',
      'X-Correlation-Id': 'corr-9941-8823-aa01',
      'X-DHL-Signature': 'sha256=4f881c002a9b...'
    },
    samplePayload: {
      eventType: 'TrackingUpdated',
      trackingNumber: 'ABC123456',
      status: 'IN_TRANSIT',
      location: 'Frankfurt Hub'
    }
  },

  pay: {
    id: 'pay',
    name: 'Payment Service',
    sub: 'Payment Intents & Capture',
    codePath: 'src/Platform.Integration/Payments/PaymentService.cs',
    moduleIndex: 4,
    icon: '🧾',
    color: '#2FD4C4',
    accentColor: '#10B981',
    pos: new THREE.Vector3(5, 0, -35),
    size: { width: 11, height: 32, depth: 11 },
    description: 'Orchestrates payment intent creation, capture, and refund lifecycle. Ensures idempotency tracking for financial safety.',
    why: 'Generates unique PaymentId keys and guarantees that retried payment attempts re-use the existing intent without creating double charges.',
    csharpCode: `public async Task<PaymentIntentResult> CreateIntentAsync(PaymentIntentRequest req)
{
    var idempotencyKey = req.PaymentId;
    return await _paymentProvider.CreatePaymentIntentAsync(req);
}`,
    tags: ['Domain Service', 'Payment Intent', 'Idempotency'],
    samplePayload: {
      paymentId: 'PAY-2026-000001',
      status: 'INTENT_CREATED',
      amount: 110.0,
      createdAt: '2026-08-05T00:33:00Z'
    }
  },

  bank: {
    id: 'bank',
    name: 'Bank Adapter',
    sub: 'Idempotency-Key + HMAC Security',
    codePath: 'src/Platform.Integration/Payments/BankPaymentProvider.cs',
    moduleIndex: 4,
    icon: '🏦',
    color: '#B197FC',
    accentColor: '#845EF7',
    pos: new THREE.Vector3(35, 0, -35),
    size: { width: 14, height: 42, depth: 14 },
    description: 'Translates domain payment requests into secure bank HTTP calls. Injects Idempotency-Key, X-Client-Id, and X-Signature headers.',
    why: 'Protects financial transactions from double-charging and replay attacks. Executes payment EXACTLY ONCE regardless of client retries.',
    csharpCode: `request.Headers.Add("Idempotency-Key", idempotencyKey);
request.Headers.Add("X-Client-Id", _options.ClientId);
request.Headers.Add("X-Signature", HmacSigner.HeaderValue(body, _options.HmacKey));`,
    tags: ['Adapter', 'Bank API', 'Idempotency', 'HMAC-SHA256'],
    httpHeaders: {
      'Idempotency-Key': 'PAY-2026-000001',
      'X-Client-Id': 'MERCHANT-PLATFORM-88',
      'X-Signature': 'sha256=e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
    },
    samplePayload: {
      bankRef: 'BANK-REF-PAY-2026-000001',
      status: 'AUTHORIZED',
      chargedAmount: 110.0,
      currency: 'YER'
    }
  },

  bus: {
    id: 'bus',
    name: 'Event Bus',
    sub: 'Channels ⇄ RabbitMQ / Kafka',
    codePath: 'src/Platform.Integration/Events/InMemoryEventBus.cs',
    moduleIndex: 7,
    icon: '📡',
    color: '#FFD43B',
    accentColor: '#FAB005',
    pos: new THREE.Vector3(0, 0, 0),
    size: { width: 12, height: 50, depth: 12 },
    description: 'The central communications hub delivering IntegrationEvents asynchronously using System.Threading.Channels or message brokers.',
    why: 'Decouples event producers from consumers. Swapping Channel for RabbitMQ/Kafka requires ZERO changes to domain code.',
    csharpCode: `await foreach (var evt in _bus.Reader.ReadAllAsync(stoppingToken))
{
    _log.LogInformation("→ Accounting: post {Type} | Notification: notify | Analytics: metric", evt.Type);
}`,
    tags: ['Event-Driven', 'Pub/Sub', 'Channels', 'BackgroundService'],
    samplePayload: {
      eventId: 'EVT-7720-9912',
      eventType: 'PaymentCompleted',
      timestamp: '2026-08-05T00:33:01Z',
      payload: {
        paymentId: 'PAY-2026-000001',
        amount: 110.0,
        merchantId: 'MERCHANT-100',
        shippingFee: 10.0
      }
    }
  },

  acc: {
    id: 'acc',
    name: 'Accounting Service',
    sub: 'Double-Entry Ledger',
    codePath: 'src/Platform.Integration/Events/Consumers/AccountingConsumer.cs',
    moduleIndex: 7,
    icon: '📒',
    color: '#B197FC',
    accentColor: '#9C36B5',
    pos: new THREE.Vector3(35, 0, 0),
    size: { width: 11, height: 30, depth: 11 },
    description: 'Listens to PaymentCompleted events to post balanced double-entry accounting ledger entries (Debit Customer / Credit Merchant).',
    why: 'Maintains financial integrity through immutable ledger entries rather than mutable balance fields. Single source of truth.',
    csharpCode: `// Consumer posts immutable ledger entry
await _ledger.PostEntryAsync(new LedgerEntry {
    DebitAccount = "Customer_110",
    CreditAccount = "Merchant_100",
    ShippingFee = "DHL_10"
});`,
    tags: ['Consumer', 'Accounting', 'Double-Entry', 'Ledger'],
    samplePayload: {
      journalId: 'JRNL-2026-9901',
      entries: [
        { account: 'DEBIT_CUSTOMER', amount: 110.0 },
        { account: 'CREDIT_MERCHANT', amount: 100.0 },
        { account: 'CREDIT_SHIPPING_POOL', amount: 10.0 }
      ]
    }
  },

  not: {
    id: 'not',
    name: 'Notification Service',
    sub: 'SMS · Email · In-App Alerts',
    codePath: 'src/Platform.Integration/Events/Consumers/NotificationConsumer.cs',
    moduleIndex: 7,
    icon: '🔔',
    color: '#63E6A0',
    accentColor: '#20C997',
    pos: new THREE.Vector3(35, 0, 25),
    size: { width: 10, height: 26, depth: 10 },
    description: 'Dispatches real-time alerts (SMS, Email, Push) upon payment authorization and shipment status updates.',
    why: 'Asynchronous event consumer; failure to send SMS never blocks or rolls back payment authorization.',
    csharpCode: `public async Task HandleAsync(PaymentCompletedEvent evt)
{
    await _smsClient.SendAsync(evt.CustomerPhone, "Your payment of " + evt.Amount + " YER was authorized!");
}`,
    tags: ['Consumer', 'Notification', 'SMS', 'Async'],
    samplePayload: {
      channel: 'SMS',
      recipient: '+967-771234567',
      message: 'Your payment of 110 YER was authorized successfully. Tracking: ABC123456'
    }
  },

  ana: {
    id: 'ana',
    name: 'Analytics Service',
    sub: 'Metrics · Telemetry · BI Reports',
    codePath: 'src/Platform.Integration/Events/Consumers/AnalyticsConsumer.cs',
    moduleIndex: 7,
    icon: '📊',
    color: '#4DABF7',
    accentColor: '#339AF0',
    pos: new THREE.Vector3(35, 0, 50),
    size: { width: 10, height: 28, depth: 10 },
    description: 'Aggregates real-time business telemetry, payment performance metrics, and logistics conversion rates.',
    why: 'Provides real-time business intelligence without degrading API response latency.',
    csharpCode: `public void TrackMetric(IntegrationEvent evt)
{
    _metrics.Increment("payments.completed.total", 1, new Tag("provider", evt.Provider));
}`,
    tags: ['Consumer', 'Analytics', 'Metrics', 'BI'],
    samplePayload: {
      metricName: 'payments.completed.total',
      value: 1,
      tags: { provider: 'Bank', currency: 'YER', latencyMs: 142 }
    }
  },

  ship: {
    id: 'ship',
    name: 'Shipping Service',
    sub: 'IShippingProvider Injected Hub',
    codePath: 'src/Platform.Integration/Shipping/ShippingService.cs',
    moduleIndex: 5,
    icon: '🚚',
    color: '#FFA94D',
    accentColor: '#F59F00',
    pos: new THREE.Vector3(-35, 0, 35),
    size: { width: 12, height: 28, depth: 12 },
    description: 'Coordinates order fulfillment by dispatching shipment creation commands through the injected IShippingProvider interface.',
    why: 'Depends exclusively on abstractions (IShippingProvider). Completely decoupled from DHL or carrier specific HTTP APIs.',
    csharpCode: `public class ShippingService
{
    private readonly IShippingProvider _provider;
    public ShippingService(IShippingProvider provider) => _provider = provider;

    public async Task<ShipmentResult> CreateAsync(ShipmentRequest req)
        => await _provider.CreateShipmentAsync(req);
}`,
    tags: ['Domain Service', 'Logistics', 'DIP', 'Strategy'],
    samplePayload: {
      shipmentId: 'SHIP-9910',
      carrier: 'DHL_EXPRESS',
      origin: 'Sanaa Tech Hub',
      destination: 'Customer Address'
    }
  },

  dhl: {
    id: 'dhl',
    name: 'DHL Adapter',
    sub: 'OAuth2 + Circuit Breaker',
    codePath: 'src/Platform.Integration/Shipping/DhlShippingProvider.cs',
    moduleIndex: 5,
    icon: '🌐',
    color: '#FFA94D',
    accentColor: '#D9480F',
    pos: new THREE.Vector3(-10, 0, 35),
    size: { width: 13, height: 32, depth: 13 },
    description: 'Implements IShippingProvider via DHL Express REST API. Manages OAuth2 client credentials and resilience handlers.',
    why: 'If DHL changes API schema or endpoint URLs, ONLY this adapter is modified. Protected by Circuit Breaker & Retry handlers.',
    csharpCode: `// Resilient HTTP Client with Circuit Breaker
services.AddHttpClient<DhlShippingProvider>()
    .AddStandardResilienceHandler(); // Retries + Circuit Breaker + Timeout`,
    tags: ['Adapter', 'DHL API', 'Circuit Breaker', 'OAuth2'],
    httpHeaders: {
      'Authorization': 'Bearer eyJhbGciOiJSUzI1NiIs...',
      'DHL-API-Key': 'dhl_live_key_992183'
    },
    samplePayload: {
      trackingNumber: 'ABC123456',
      status: 'LABEL_CREATED',
      estimatedDelivery: '2026-08-06T12:00:00Z'
    }
  },

  ext: {
    id: 'ext',
    name: 'DHL External API',
    sub: 'developer.dhl.com / Carrier Port',
    codePath: 'https://developer.dhl.com',
    icon: '📦',
    color: '#FFA94D',
    accentColor: '#FD7E14',
    pos: new THREE.Vector3(15, 0, 55),
    size: { width: 14, height: 24, depth: 14 },
    description: 'Third-party global courier API server and webhooks provider.',
    why: 'External system outside our domain boundary. Unpredictable network conditions mitigated by Circuit Breaker and Webhook HMAC verification.',
    csharpCode: `POST https://api-eu.dhl.com/shipments
Authorization: Bearer <oauth2_token>
DHL-API-Key: <api_key>`,
    tags: ['External API', '3rd-Party', 'HTTPS', 'Webhooks'],
    samplePayload: {
      event: 'SHIPMENT_DISPATCHED',
      location: 'Frankfurt Hub',
      statusCode: 200
    }
  }
};

export const CORRIDOR_LINKS: LinkData[] = [
  { from: 'app', to: 'api', label: 'POST /api/payments/intents' },
  { from: 'api', to: 'pay', label: 'Route & Validate' },
  { from: 'pay', to: 'bank', label: 'Idempotency-Key + HMAC' },
  { from: 'pay', to: 'bus', label: 'PaymentCompleted Event' },
  { from: 'bus', to: 'acc', label: 'Double-Entry Post' },
  { from: 'bus', to: 'not', label: 'SMS & Email Alert' },
  { from: 'bus', to: 'ana', label: 'Track Metrics' },
  { from: 'bus', to: 'ship', label: 'ShipmentCreated Cmd' },
  { from: 'ship', to: 'dhl', label: 'CreateShipmentAsync' },
  { from: 'dhl', to: 'ext', label: 'HTTPS OAuth2 Request' },
  { from: 'ext', to: 'bus', label: 'Webhook (TrackingUpdated)', dashed: true }
];
