export interface BotCheckInput {
  honeypot?: string;
  formStartedAt?: number;
  captchaToken?: string;
  remoteIp?: string;
}

export interface BotCheckResult {
  ok: boolean;
  reason?: string;
}

export async function verifyBotProtection(
  input: BotCheckInput
): Promise<BotCheckResult> {
  // 1. Honeypot trap: automated bots typically fill hidden fields
  if (input.honeypot && input.honeypot.trim().length > 0) {
    return { ok: false, reason: 'Submission rejected.' };
  }

  // 2. Minimum interaction time check (>= 800ms) when client supplies start timestamp
  if (typeof input.formStartedAt === 'number' && Number.isFinite(input.formStartedAt)) {
    const elapsed = Date.now() - input.formStartedAt;
    if (elapsed >= 0 && elapsed < 800) {
      return { ok: false, reason: 'Please take a moment before submitting.' };
    }
  }

  // 3. Cloudflare Turnstile verification (when configured)
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (turnstileSecret) {
    if (!input.captchaToken) {
      return { ok: false, reason: 'Verification challenge required.' };
    }
    try {
      const form = new URLSearchParams();
      form.set('secret', turnstileSecret);
      form.set('response', input.captchaToken);
      if (input.remoteIp) form.set('remoteip', input.remoteIp);

      const resp = await fetch(
        'https://challenges.cloudflare.com/turnstile/v0/siteverify',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: form.toString(),
        }
      );
      const data = (await resp.json()) as { success?: boolean };
      if (!data.success) {
        return { ok: false, reason: 'Bot verification failed. Please try again.' };
      }
      return { ok: true };
    } catch {
      return { ok: false, reason: 'Unable to verify bot protection challenge.' };
    }
  }

  // 4. hCaptcha verification fallback (when configured)
  const hcaptchaSecret = process.env.HCAPTCHA_SECRET_KEY?.trim();
  if (hcaptchaSecret) {
    if (!input.captchaToken) {
      return { ok: false, reason: 'Verification challenge required.' };
    }
    try {
      const form = new URLSearchParams();
      form.set('secret', hcaptchaSecret);
      form.set('response', input.captchaToken);
      if (input.remoteIp) form.set('remoteip', input.remoteIp);

      const resp = await fetch('https://api.hcaptcha.com/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      });
      const data = (await resp.json()) as { success?: boolean };
      if (!data.success) {
        return { ok: false, reason: 'Captcha verification failed.' };
      }
    } catch {
      return { ok: false, reason: 'Unable to verify captcha challenge.' };
    }
  }

  return { ok: true };
}
