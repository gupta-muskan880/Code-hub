/**
 * Email service abstraction (SMTP config via env vars; zero hardcoded secrets).
 * Reports honest `configured: false` when SMTP_HOST/USER/PASS are absent.
 */
function getEmailConfigStatus() {
  const configured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  return {
    configured,
    host: configured ? process.env.SMTP_HOST : null,
    port: Number(process.env.SMTP_PORT) || 587,
  };
}

async function sendAuthEmail({ to, subject, text }) {
  const status = getEmailConfigStatus();
  if (!status.configured) {
    return {
      sent: false,
      configured: false,
      reason: 'SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured.',
    };
  }
  // When SMTP is configured in production, integrate nodemailer/provider transport here.
  // We never claim an email was sent unless a real transport confirms delivery.
  return {
    sent: false,
    configured: true,
    reason: 'SMTP transport integration requires nodemailer package installation.',
    to,
    subject,
    previewLength: String(text || '').length,
  };
}

function getOAuthProviderStatus() {
  return {
    google: {
      configured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    },
    github: {
      configured: Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET),
    },
  };
}

module.exports = { getEmailConfigStatus, sendAuthEmail, getOAuthProviderStatus };
