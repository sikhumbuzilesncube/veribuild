/**
 * PayNow SDK Integration — Rekap (GatekeeperAI)
 * Uses the official `paynow` npm package — same SDK ID as VeriBuild (25438).
 */

// eslint-disable-next-line @typescript-eslint/no-var-requires
let Paynow: any;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Paynow = require("paynow").Paynow;
} catch {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require("paynow");
  Paynow = mod.Paynow || mod.default?.Paynow || mod;
}

const PAYNOW_CONFIG = {
  integrationId:
    process.env.PAYNOW_SDK_INTEGRATION_ID ||
    process.env.PAYNOW_INTEGRATION_ID ||
    "25438",
  integrationKey:
    process.env.PAYNOW_SDK_INTEGRATION_KEY ||
    process.env.PAYNOW_INTEGRATION_KEY ||
    "",
  resultUrl:
    process.env.PAYNOW_RESULT_URL ||
    "https://rekap.gatekeeperai.co.zw/api/paynow-webhook",
  returnUrl:
    process.env.PAYNOW_RETURN_URL ||
    "https://rekap.gatekeeperai.co.zw/pricing",
};

export function getPaynowInstance() {
  const paynow = new Paynow(
    PAYNOW_CONFIG.integrationId,
    PAYNOW_CONFIG.integrationKey
  );
  paynow.resultUrl = PAYNOW_CONFIG.resultUrl;
  paynow.returnUrl = PAYNOW_CONFIG.returnUrl;
  return paynow;
}

export type InitiateResult =
  | { ok: true; payurl: string; pollurl: string }
  | { ok: false; error: string };

export async function initiatePaynow(input: {
  reference: string;
  amount: number;
  info: string;
  email?: string;
}): Promise<InitiateResult> {
  try {
    const paynow = getPaynowInstance();
    const payment = paynow.createPayment(
      input.reference,
      input.email || "noreply@gatekeeperai.co.zw"
    );
    payment.add(input.info, input.amount);

    const response = await paynow.send(payment);

    if (!response.success) {
      return {
        ok: false,
        error: response.error || "PayNow rejected the request.",
      };
    }

    return {
      ok: true,
      payurl: response.redirectUrl,
      pollurl: response.pollUrl,
    };
  } catch (err: any) {
    return { ok: false, error: err?.message || "PayNow SDK error." };
  }
}

export async function pollPaynow(pollUrl: string): Promise<{
  paid: boolean;
  status: string;
}> {
  try {
    const paynow = getPaynowInstance();
    const result = await paynow.pollTransaction(pollUrl);
    const statusStr = String(result.status || "").toLowerCase();

    const paid =
      statusStr === "paid" ||
      statusStr === "completed" ||
      statusStr === "successful" ||
      (result as any).paid === true ||
      (result as any).paid === "true";

    return { paid, status: result.status || "Unknown" };
  } catch (err: any) {
    return { paid: false, status: err?.message || "Error" };
  }
}
