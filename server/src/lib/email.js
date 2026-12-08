// Outgoing mail. One function, so the provider can be swapped without touching callers.
//   EMAIL_MODE = "log"     write to the server log only (development)
//   EMAIL_MODE = "resend"  send through Resend's HTTP API (needs RESEND_API_KEY)

export async function sendEmail(env, { to, subject, text }) {
  const mode = env.EMAIL_MODE || 'log';
  if (mode === 'log') {
    console.log(`[email:log] to=${to} subject=${subject}\n${text}`);
    return;
  }
  if (mode === 'resend') {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [to], subject, text }),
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
