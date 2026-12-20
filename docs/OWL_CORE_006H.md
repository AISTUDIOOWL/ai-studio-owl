# OWL Intelligence Core — 006H Live Cloud Connection

## Scope and gates

Mission 006G's offline gateway and adapters remain internal. 006H adds an operator-only smoke test with real HTTPS metadata and optional fixed-message inference. No existing chat/UI/game is switched to cloud. No new public API, paid fallback, BYOK activation or GRIDBREAKERS changes. Normal CI never contacts providers.

- Metadata: authenticate against Gemini's model list, OpenRouter's current-key and model lists, and Workers AI model search. Metadata availability is **not** a proof of free inference.
- Live: OpenRouter verifies the current key's free tier, remaining free-request quota, exact GPT-OSS or existing Qwen/DeepSeek-family `:free` model and zero advertised prices immediately before one inference. The adapter constrains maximum provider price to zero, disables provider fallback and requires reported cost zero. No other model is tried after an inference attempt. If GPT-OSS is not available at zero price, already-planned Qwen or DeepSeek text models with a verified zero-cost suffix are preferred. As a final option, the exact documented OpenRouter free-only router (openrouter/free) is allowed only if the same live catalog zero-price and free-tier quota checks pass. No arbitrary unsuffixed model is permitted.
- Gemini and Cloudflare: a successful model list does not attest billing. Only an explicit, unexpired server-side free-plan attestation for the exact available model allows a fixed prompt. Confirm the account is free-only, eligibility/quota is available and no overage is possible; never enable paid billing. No real customer input is used.
- Reports contain fixed status strings, selected model, elapsed time and cost evidence only; no keys, account identifiers, upstream response bodies, generated text or error details.
- The smoke goes through the gateway/router with one in-process reservation, sufficient only for an operator invocation. Durable authenticated quotas and the public integration are future work. No public users can invoke the probe.

## Operator execution

All four provider credentials must be supplied only as Secret environment variables in Vercel Preview. Never add them to GitHub, a browser bundle or chat. Existing production build command remains unchanged.

Run the following explicitly in a separate Vercel Preview build (temporary validation branch; do not merge a modified build command):

```sh
node owl-intelligence-core/preview-check.mjs           # metadata only
node owl-intelligence-core/preview-check.mjs --live    # verified free inference
```

Both commands require Vercel's actual preview environment (`VERCEL=1`, `VERCEL_ENV=preview`). The script logs `OWL_006H_REPORT` JSON and returns exit code 2 if any required part is incomplete. A partial report does not qualify as a successful three-provider live test. No changes to the project-level build command, production env or billing are needed.

For Gemini/Cloudflare, when confirmed, supply `OWL_CORE_FREE_APPROVALS` as a **server-side Preview-only** JSON array, with entries:

```json
[
  {"id":"gemini-flash","provider":"gemini","model":"<exact-model-id>","capability":"text","verifiedFree":true,"billingDisabled":true,"expiresAt":0},
  {"id":"workers-ai","provider":"cloudflare","model":"<exact-model-id>","capability":"text","verifiedFree":true,"billingDisabled":true,"expiresAt":0}
]
```

The example is deliberately inert. Replace each placeholder and expiry (UTC epoch milliseconds, short-lived future timestamp) only after verifying the actual provider dashboard and published free terms. Do not assume a model name is a free tariff. For Gemini, verify Free Tier/eligible project and model; for Cloudflare, verify Workers Free (not Paid) and remaining allocation. No automatic approval or model selection from the metadata response. Remove attestations after testing.

## Offline verification

```sh
node --test owl-intelligence-core/*.test.mjs
```

Covers default-off preview guard, auth/quota, fixed prompt, no paid fallback, catalog restrictions/expiration, metadata-only behavior, error redaction, explicit free-tier and quota checks, cost reporting and one-attempt limitation. Live results must be recorded separately with Preview build evidence.

## Provider references

- Gemini billing and models: https://ai.google.dev/gemini-api/docs/billing and https://ai.google.dev/api/models
- OpenRouter free models and current key: https://openrouter.ai/collections/free-models and https://openrouter.ai/docs/api/api-reference/api-keys/get-current-api-key
- OpenRouter routing: https://openrouter.ai/docs/guides/routing/provider-selection
- Workers AI pricing and model search: https://developers.cloudflare.com/workers-ai/platform/pricing/ and https://developers.cloudflare.com/api/ai/models/methods/list/

## Execution record — 2026-12-20 (Brazil)

- Base: `883c7aaf` (006G merged; 006B metering regression also merged).
- Implementation tested: `4ee1ccb4`; isolated smoke build: `ac33ea7e`.
- GitHub Actions: OWL Core Validation and OWL Intelligence Core passed; local tests: 28/28.
- Normal feature Preview build: READY. Dedicated live Preview build: READY.
- Evidence: https://vercel.com/asg-1a1a/ai-studios-games/Fp1QfTSGNZnAcPeKx9DFgWkHAhTA
- Build log `OWL_006H_REPORT`: status **passed**, mode **live**.

| Provider | Verified model / route | Metadata | Fixed-message generation | Total probe time | Cost evidence |
| --- | --- | --- | --- | ---: | --- |
| Gemini | gemini-3.1-flash-lite | passed | passed | 557 ms | account owner confirmed eligible Free Tier, no billing and quota; published free tariff |
| OpenRouter | openrouter/free | passed | passed | 1420 ms | current Free tier and remaining quota; zero price catalog; response usage.cost=0 |
| Cloudflare | @cf/openai/gpt-oss-120b | passed | passed | 1143 ms | account owner confirmed Workers Free with quota; free allocation, no upgrade |

The timings include metadata and inference, not a standalone generation benchmark. The first two diagnostics correctly blocked inference because attestations were absent and the exact GPT-OSS/Qwen/DeepSeek variants were not available at zero price in OpenRouter's live inventory. The documented free-only router passed after exact zero-price verification. Its selected underlying model was not logged. Gemini and Cloudflare had time-limited, branch-scoped attestations only after account-owner confirmation. They were cleared to an empty array after the successful test; the temporary validation branch no longer runs inference in its build command. No Production credentials/billing changes, no paid provider requests, no public endpoint, no GRIDBREAKERS changes.

The first build reported a pre-existing npm critical-severity warning. A dedicated audit identified Vite 6.4.5 / GHSA-p4f5-76q4-ffq7 (network-exposed dev server). Applied the official same-major patch Vite 6.4.6, pinned the manifest and regenerated the lock with npm (only the Vite entry changed). Post-fix npm audit returned 0 vulnerabilities, exit 0; 28/28 core tests still passed. Advisory: https://github.com/advisories/GHSA-p4f5-76q4-ffq7. The core CI workflow now also watches dependency manifests and runs an npm critical-severity audit gate. Large bundle size warnings remain outside this mission's scope.
