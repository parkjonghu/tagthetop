// Outgoing mail. One function, so the provider can be swapped without touching callers.
//   EMAIL_MODE = "log"     write to the server log only (development)
//   EMAIL_MODE = "resend"  send through Resend's HTTP API (needs RESEND_API_KEY)

export async function sendEmail(env, { to, subject, text, replyTo }) {
  const mode = env.EMAIL_MODE || 'log';
  if (mode === 'log') {
    console.log(`[email:log] to=${to}${replyTo ? ` reply-to=${replyTo}` : ''} subject=${subject}\n${text}`);
    return;
  }
  if (mode === 'resend') {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    if (!res.ok) throw new Error(`email_failed_${res.status}`);
    return;
  }
  throw new Error(`unknown EMAIL_MODE ${mode}`);
}

export function codeEmail(code) {
  return {
    subject: `${code} is your TagTheTop code`,
    text: `Your TagTheTop code is ${code}\n\nIt works for 10 minutes. If you did not ask for it, ignore this email.`,
  };
}

// True when mail really leaves the server: a mail service is set up.
export const mailIsOn = (env) => !!(env.EMAIL_MODE && env.EMAIL_MODE !== 'log');
