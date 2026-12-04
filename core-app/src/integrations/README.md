# integrations

PayGate, the payment gateway, simulated in memory.

| File | What it holds |
|---|---|
| `index.ts` | Public exports and `createPaymentProvider(gateway)` |
| `payment-provider.ts` | `PaymentProvider` interface (`charge`, `refund`), `ProviderError`, `isRetryableProviderError` |
| `paygate-v2-adapter.ts` | `PayGateV2Adapter` |
| `legacy-paygate-adapter.ts` | `LegacyPayGateAdapter` (PayGate v1) |
| `mock-paygate.ts` | `MockPayGate`: the in-memory gateway, with failure injection for tests |
