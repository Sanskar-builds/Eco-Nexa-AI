/**
 * EcoCampus AI — Automatic WhatsApp Alert Service (Twilio WhatsApp API)
 */

const whatsappAlertLog = [];

export async function sendWhatsAppAlert({ title, message, location = 'Campus', severity = 'HIGH', to }) {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886';
  const rawTo = to || process.env.WHATSAPP_ALERT_TO;
  const targetTo = rawTo ? (rawTo.startsWith('whatsapp:') ? rawTo : `whatsapp:${rawTo}`) : null;

  const body = `EcoCampus Alert (${severity}): ${title} at ${location}. ${message} Please check and take action.`;
  const timestamp = new Date().toISOString();

  if (!sid || !token || !targetTo) {
    const entry = {
      id: whatsappAlertLog.length + 1,
      status: 'simulated (configure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, WHATSAPP_ALERT_TO in .env)',
      to: targetTo || 'not-set',
      body,
      timestamp,
    };
    whatsappAlertLog.unshift(entry);
    return entry;
  }

  try {
    const auth = Buffer.from(`${sid}:${token}`).toString('base64');
    const sendTwilio = async (params) => {
      const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams(params).toString(),
      });
      return { ok: r.ok, data: await r.json() };
    };

    let { ok, data } = await sendTwilio({ From: from, To: targetTo, Body: body });

    // Fallback for Twilio Sandbox accounts enforcing ContentSid templates
    if (!ok && /ContentSid/i.test(data?.message || '')) {
      const contentSid = process.env.TWILIO_CONTENT_SID || 'HX6a0f411e81d092c214c00d5e2727cc36';
      ({ ok, data } = await sendTwilio({
        From: from,
        To: targetTo,
        ContentSid: contentSid,
      }));
    }

    const entry = {
      id: whatsappAlertLog.length + 1,
      status: ok ? 'sent' : 'failed',
      twilio_sid: data.sid || null,
      error: ok ? null : data.message || 'Twilio API error',
      to: targetTo,
      body,
      timestamp,
    };
    whatsappAlertLog.unshift(entry);
    return entry;
  } catch (err) {
    const entry = {
      id: whatsappAlertLog.length + 1,
      status: 'failed',
      error: err.message,
      to: targetTo,
      body,
      timestamp,
    };
    whatsappAlertLog.unshift(entry);
    return entry;
  }
}

export function getWhatsAppAlertLogs() {
  return whatsappAlertLog;
}
