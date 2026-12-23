# Software Orchestration Reference

## Purpose of Phase 5

Phase 5 adds a `## Build order and contracts` section to the feature's `dev-plan.md` and makes
every task's `depends_on` agree with it. When the owner approves it (Gate 5) the plan becomes
`status: approved` and development can start. It answers three questions before any engineer
writes a line of code:
1. **What is the exact API contract** — shared source of truth so FE and BE can build independently?
2. **What is the build order** — what must exist before anything else can start?
3. **How do FE and BE work in parallel** — what mocks allow FE to build before BE is ready?

---

## API contract specification

The contract is the single most important output of Phase 5. It is approved by the owner at
Gate 5, before Phase 6 starts. For a system with domain contracts (Phase 2.5), this section
does not restate them: it links `docs/contracts/domain-{name}.yaml` and adds only what the
tracks of this feature share.

The code in this file is an example in one stack (NestJS, React, MSW). Use the project's own
tools, from `docs/overview/tech-stack.md`; the rules are what carry over.

### REST contract format

```markdown
## API Contract v1.0

### POST /api/orders

**Auth:** Bearer JWT (role: customer)
**Request:**
```json
{
  "items": [
    { "productId": "string (UUID)", "qty": "integer (1–999)" }
  ],
  "couponCode": "string (optional, max 20 chars)"
}
```
**Response 201:**
```json
{
  "orderId":           "string (UUID)",
  "total":             "integer (cents)",
  "status":            "confirmed | pending",
  "estimatedDelivery": "string (ISO 8601 date)"
}
```
**Error responses:**
| Status | Code                | When |
|--------|---------------------|------|
| 401    | UNAUTHORIZED        | No / invalid token |
| 403    | FORBIDDEN           | Wrong role |
| 409    | OUT_OF_STOCK        | Item has zero stock |
| 422    | VALIDATION_ERROR    | Missing/invalid fields |
| 500    | INTERNAL_ERROR      | Unexpected server error |

**Side effects:**
- inventory.stock decremented for each item
- order.created event published

**Headers on success:**
- Location: /api/orders/{orderId}
```

### Typed contract (NestJS DTO → OpenAPI → generated client)

The DTO is the single source of truth. Decorate it with `@nestjs/swagger` +
`class-validator`, export the OpenAPI spec, and generate the browser types from that
spec — never hand-maintain a second copy of the shapes.

```ts
// api/src/modules/orders/dto/create-order.dto.ts
export class CreateOrderDto {
  @ApiProperty({ type: [OrderItemDto] })
  @ArrayNotEmpty({ message: 'Cart is empty' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items!: OrderItemDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  couponCode?: string;
}

export class CreateOrderResponseDto {
  @ApiProperty() orderId!: string;
  @ApiProperty() total!: number;
  @ApiProperty({ enum: ['confirmed', 'pending'] }) status!: 'confirmed' | 'pending';
  @ApiProperty({ format: 'date' }) estimatedDelivery!: string;
}
```

```ts
// web/src/api-client/types.ts — GENERATED from the OpenAPI spec, do not hand-edit
export interface CreateOrderRequest {
  items: Array<{ productId: string; qty: number }>;
  couponCode?: string;
}

export interface CreateOrderResponse {
  orderId:           string;
  total:             number;
  status:            'confirmed' | 'pending';
  estimatedDelivery: string;
}

export type CreateOrderError =
  | { code: 'UNAUTHORIZED' }
  | { code: 'FORBIDDEN' }
  | { code: 'OUT_OF_STOCK'; productId: string }
  | { code: 'VALIDATION_ERROR'; fields: Record<string, string[]> };
```

---

## Tracks

Tasks are built one at a time, so "parallel" here means independent: neither track waits for
the other to be finished, and the order between them is free.

```
BACKEND   domain logic and its unit cases → repository layer → endpoints → error paths, guards
FRONTEND  components against mocks → forms and validation → connect to the real API
TEST      the last task: end-to-end specs, the full suite, the report
SHARED    contract types (both tracks read them from the first task)
          migrations (backend writes; the frontend reads through the API)
          CI pipeline (every task runs through the same one)
```

### Integration checkpoint

Define the exact task after which FE switches from MSW to real API:

```
Integration checkpoint: T-007, after T-004 (POST /api/orders) is in review
  → FE removes MSW override for POST /api/orders
  → the UI runs against the real API in the test environment
  → the API cases and the UI's component cases both pass: same request, same response shape
```

---

## Mock strategy (Frontend)

FE must never be blocked waiting for BE. The mock strategy defines how FE builds
independently using MSW (Mock Service Worker).

```ts
// tests/mocks/handlers.ts — mirrors the Phase 5 API contract exactly
import { http, HttpResponse } from 'msw';

export const handlers = [
  // Happy path — matches Phase 5 contract response shape
  http.post('/api/orders', async ({ request }) => {
    const body = await request.json() as CreateOrderRequest;
    if (!body.items?.length) {
      return HttpResponse.json(
        { error: { code: 'VALIDATION_ERROR', fields: { items: ['Cart is empty'] } } },
        { status: 422 }
      );
    }
    return HttpResponse.json<CreateOrderResponse>({
      orderId:           crypto.randomUUID(),
      total:             body.items.reduce((s, i) => s + i.qty * 2490, 0),
      status:            'confirmed',
      estimatedDelivery: '2025-06-01',
    }, { status: 201 });
  }),
];
```

**Rule:** MSW handler response shapes must be byte-for-byte compatible with the real API
contract. If the real API changes, the MSW handler changes first — this is the contract.

---

## Event contract (if event-driven)

```markdown
## Event: order.created

**Producer:** order-service
**Consumers:** notification-service, inventory-service, analytics-service
**Broker:** Kafka topic: orders.events
**Schema:**
```json
{
  "eventId":   "UUID",
  "eventType": "order.created",
  "occurredAt":"ISO 8601 timestamp",
  "payload": {
    "orderId":  "UUID",
    "userId":   "UUID",
    "items":    [{ "productId": "UUID", "qty": "integer" }],
    "total":    "integer (cents)"
  }
}
```
**Guarantee:** At-least-once delivery. Consumers must be idempotent on eventId.
```

---

## Build order: critical path

Write the critical path in the plan, as task ids, so it is clear what must land first:

```
T-001 (workspace, CI) → T-002 (schema) → T-003 (domain) → T-004 (endpoint) → T-007 (connect) → T-008 (automate tests)
Off the critical path: T-005, T-006 (UI against mocks)
```

---

## Orchestration checklist (Phase 5 gate)

Before presenting to human for approval:
- [ ] API contract has all endpoints with full request/response/error shapes
- [ ] Web client types are generated from the OpenAPI spec, not hand-written (no field name drift)
- [ ] MSW handlers generated for every endpoint in the contract
- [ ] No UI task depends on an API task except through the integration checkpoint
- [ ] Integration checkpoint clearly named (which task)
- [ ] Event contracts defined if event-driven architecture chosen
- [ ] Critical path identified, as task ids, and every `depends_on` agrees with it
- [ ] The section is in `dev-plan.md`, which is still `draft` until the owner approves
