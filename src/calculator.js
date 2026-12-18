import { PROCESSORS } from "./data.js";

export function roundCents(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function clampAmount(value, fallback = 100) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.min(10_000_000, num);
}

export function getEffectiveRate(processor, options = {}) {
  const isInternational = Boolean(options.isInternational);
  const needsFx = Boolean(options.needsFx);
  return (
    processor.pctRate +
    (isInternational ? processor.intlSurchargePct : 0) +
    (needsFx ? processor.fxConversionPct : 0)
  );
}

export function calculateForwardFee(processor, grossAmount, options = {}) {
  const gross = roundCents(clampAmount(grossAmount, 100));
  const rate = getEffectiveRate(processor, options);
  const rawFee = gross * rate + processor.fixedUsd;
  const fee = roundCents(Math.min(gross, rawFee));
  const net = roundCents(gross - fee);
  const effectivePct = gross > 0 ? (fee / gross) * 100 : 0;

  return {
    processor,
    mode: "forward",
    grossAmount: gross,
    feeAmount: fee,
    netAmount: net,
    effectiveRatePct: effectivePct,
    appliedPctRate: rate * 100,
    fixedUsd: processor.fixedUsd,
  };
}

export function calculateReversePricing(processor, targetNetAmount, options = {}) {
  const targetNet = roundCents(clampAmount(targetNetAmount, 100));
  const rate = getEffectiveRate(processor, options);
  const rawCharge = (targetNet + processor.fixedUsd) / (1 - rate);
  let charge = Math.ceil((rawCharge - 1e-9) * 100) / 100;

  // Ensure net after processor fee rounding is at least targetNet
  let fee = roundCents(charge * rate + processor.fixedUsd);
  let actualNet = roundCents(charge - fee);
  while (actualNet < targetNet) {
    charge = roundCents(charge + 0.01);
    fee = roundCents(charge * rate + processor.fixedUsd);
    actualNet = roundCents(charge - fee);
  }

  const effectivePct = charge > 0 ? (fee / charge) * 100 : 0;
  return {
    processor,
    mode: "reverse",
    targetNetAmount: targetNet,
    grossAmount: charge,
    feeAmount: fee,
    netAmount: actualNet,
    effectiveRatePct: effectivePct,
    appliedPctRate: rate * 100,
    fixedUsd: processor.fixedUsd,
  };
}

export function compareProcessors(selectedId, amount, mode = "forward", options = {}, processors = PROCESSORS) {
  const rows = processors.map((proc) =>
    mode === "reverse"
      ? calculateReversePricing(proc, amount, options)
      : calculateForwardFee(proc, amount, options)
  );
  const selected = rows.find((r) => r.processor.id === selectedId) ?? rows[0];
  return rows
    .map((row) => ({
      ...row,
      isSelected: row.processor.id === selected.processor.id,
      feeDeltaVsSelected: roundCents(row.feeAmount - selected.feeAmount),
    }))
    .sort((a, b) => a.feeAmount - b.feeAmount);
}

export function formatUsd(amount) {
  if (!Number.isFinite(amount)) return "$0.00";
  return `$${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
