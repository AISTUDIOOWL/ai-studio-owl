// Integer micro-USD accounting. Rates are micro-USD per million tokens.
export function quoteUsage({mode, rate, inputTokens, outputTokens, markupBps = 0}) {
  const integer = (v) => Number.isSafeInteger(v) && v >= 0;
  if (!["free", "premium", "byok"].includes(mode)) throw new Error("Invalid mode");
  if (![inputTokens, outputTokens, markupBps].every(integer)) throw new Error("Invalid usage");
  if (!rate || rate.verified !== true || !rate.model || !rate.provider || !rate.version) throw new Error("Unverified model tariff");
  if (mode === "free" && (rate.tier !== "free" || rate.input !== 0 || rate.output !== 0)) throw new Error("Paid fallback forbidden");
  if (!integer(rate.input) || !integer(rate.output)) throw new Error("Invalid tariff");
  if (mode === "premium" && rate.tier !== "premium") throw new Error("Invalid premium tariff");
  const ceil = (n,d) => (n+d-1n)/d;
  const cost = ceil(BigInt(inputTokens)*BigInt(rate.input)+BigInt(outputTokens)*BigInt(rate.output),1000000n);
  const charge = mode === "premium" ? ceil(cost*(10000n+BigInt(markupBps)),10000n) : 0n;
  return {provider:rate.provider,model:rate.model,tariffVersion:rate.version,mode,inputTokens,outputTokens,estimatedProviderMicroUsd:cost.toString(),estimatedWalletDebitMicroUsd:charge.toString()};
}
// Pure quote only: no provider calls, no wallet mutation, no authentication.
// Verified tariffs must originate from a trusted server-side registry.
