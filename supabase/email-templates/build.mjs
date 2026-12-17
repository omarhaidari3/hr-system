// Builds Wasl's sign-in emails (English + Arabic) from one layout.
//   node supabase/email-templates/build.mjs
// Writes one .html per email here, plus preview.html (all four, with sample data)
// to look at in a browser. Each file says where to paste it in Supabase.
//
// Email apps don't load web fonts or SVG pictures, so: Georgia / Arial / Tahoma,
// and the logo is drawn with a coloured cell and the letter و, so it shows even
// when the email app blocks pictures.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));

const C = { page: '#f2ebe2', card: '#fcfaf7', red: '#a52a2a', ink: '#342e28', inkDeep: '#241f1b', muted: '#7d7265', sand: '#d2b48c', line: '#e2dcd4', tint: '#f7f2eb' };
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = 'Arial,Helvetica,sans-serif';
const ARABIC = "Tahoma,'Segoe UI',Arial,sans-serif";

// Supabase fills these in when it sends the email.
const COMPANY = '{{ if .Data.company_name }}{{ .Data.company_name }}{{ else }}your company{{ end }}';
const COMPANY_AR = '{{ if .Data.company_name }}{{ .Data.company_name }}{{ else }}شركتك{{ end }}';
const INVITER = '{{ if .Data.invited_by }}{{ .Data.invited_by }}{{ else }}HR{{ end }}';
const INVITER_AR = '{{ if .Data.invited_by }}{{ .Data.invited_by }}{{ else }}فريق الموارد البشرية{{ end }}';

const p = (html, extra = '') => `<p style="margin:0 0 14px;${extra}">${html}</p>`;
const small = (html) => `<p style="margin:0 0 6px;color:${C.muted};font-size:13px;line-height:1.55;">${html}</p>`;

const layout = ({ preheader, eyebrow, title, body, button, after, titleAr, bodyAr, linkAr, afterAr, footer }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.page};">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.page};padding:32px 12px;">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
      <!-- Logo -->
      <tr><td style="padding:0 4px 18px;">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td width="36" align="center" valign="middle" style="width:36px;height:29px;padding:0 0 7px;background:#8a2222;border-radius:9px;font-family:Tahoma,Arial,sans-serif;font-size:24px;line-height:29px;font-weight:bold;color:#f7f2eb;mso-line-height-rule:exactly;">&#1608;</td>
          <td style="vertical-align:middle;padding-left:10px;font-family:${SANS};font-size:19px;font-weight:bold;color:${C.inkDeep};letter-spacing:-0.2px;">Wasl</td>
          {{ if .Data.company_name }}<td style="vertical-align:middle;padding-left:12px;font-family:${SANS};font-size:14px;color:${C.muted};">·&nbsp; {{ .Data.company_name }}</td>{{ end }}
        </tr></table>
      </td></tr>
      <!-- Card -->
      <tr><td style="background:${C.card};border:1px solid ${C.line};border-radius:14px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="height:4px;background:${C.red};border-radius:14px 14px 0 0;font-size:0;line-height:0;">&nbsp;</td></tr>
          <!-- English -->
          <tr><td style="padding:30px 32px 8px;font-family:${SANS};color:${C.ink};font-size:15px;line-height:1.6;">
            <p style="margin:0 0 8px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${C.red};font-weight:bold;">${eyebrow}</p>
            <h1 style="margin:0 0 16px;font-family:${SERIF};font-size:27px;line-height:1.2;font-weight:normal;color:${C.inkDeep};">${title}</h1>
            ${body}
            <table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 22px;"><tr>
              <td style="background:${C.red};border-radius:8px;">
                <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:13px 26px;font-family:${SANS};font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;">${button}</a>
              </td>
            </tr></table>
            ${after}
          </td></tr>
          <!-- Divider -->
          <tr><td style="padding:14px 32px 0;"><div style="height:1px;background:${C.sand};font-size:0;line-height:0;">&nbsp;</div></td></tr>
          <!-- Arabic -->
          <tr><td dir="rtl" align="right" style="padding:22px 32px 28px;font-family:${ARABIC};color:${C.ink};font-size:15px;line-height:1.9;text-align:right;">
            <h2 style="margin:0 0 10px;font-family:${ARABIC};font-size:20px;line-height:1.5;font-weight:bold;color:${C.inkDeep};">${titleAr}</h2>
            ${bodyAr}
            <p style="margin:0 0 12px;"><a href="{{ .ConfirmationURL }}" style="color:${C.red};font-weight:bold;text-decoration:underline;">${linkAr}</a></p>
            <p style="margin:0;color:${C.muted};font-size:13px;">${afterAr}</p>
          </td></tr>
        </table>
      </td></tr>
      <!-- Footer -->
      <tr><td style="padding:18px 6px 0;font-family:${SANS};color:${C.muted};font-size:12px;line-height:1.6;">
        ${footer}<br>
        Wasl · HR software for growing companies · <span dir="rtl">وصل</span>
      </td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>
`;

const EMAILS = [
  {
    file: 'invite.html',
    supabase: 'Invite user',
    subject: "You're invited to {{ if .Data.company_name }}{{ .Data.company_name }}{{ else }}your team{{ end }} on Wasl",
    preheader: `${INVITER} added you to ${COMPANY} on Wasl. Set your password to start.`,
    eyebrow: 'Invitation',
    title: `Welcome to ${COMPANY}`,
    body: p(`${INVITER} added you to the team on <strong>Wasl</strong>, where you can clock in and out, ask for leave, download your payslips and letters, and message HR.`) + p('To start, choose your password:', 'margin-bottom:0;'),
    button: 'Set up my account',
    after: small(`You'll sign in with <strong style="color:${C.ink};">{{ .Email }}</strong>.`) + small('The link works once. If it has expired, ask HR to send a new invitation.'),
    titleAr: `مرحباً بك في ${COMPANY_AR}`,
    bodyAr: p(`أضافك ${INVITER_AR} إلى الفريق على <strong>وصل</strong>، حيث يمكنك تسجيل الحضور والانصراف، وطلب الإجازات، وتنزيل قسائم الرواتب والخطابات، ومراسلة الموارد البشرية.`),
    linkAr: 'إعداد حسابي ←',
    afterAr: 'الرابط يعمل مرة واحدة. إذا انتهت صلاحيته، اطلب من الموارد البشرية إرسال دعوة جديدة.',
    footer: 'You received this because your company added you on Wasl.'
  },
  {
    file: 'reset-password.html',
    supabase: 'Reset password',
    subject: 'Choose a new Wasl password',
    preheader: 'Use this link to choose a new password. It works once.',
    eyebrow: 'Password',
    title: 'Choose a new password',
    body: p(`We got a request to reset the password for <strong>{{ .Email }}</strong>.`, 'margin-bottom:0;'),
    button: 'Choose a new password',
    after: small("Didn't ask for this? Ignore this email: your password stays the same.") + small('The link works once and expires soon.'),
    titleAr: 'اختر كلمة مرور جديدة',
    bodyAr: p('وصلنا طلب لإعادة تعيين كلمة المرور لهذا البريد.'),
    linkAr: 'اختيار كلمة مرور جديدة ←',
    afterAr: 'إذا لم تطلب ذلك، تجاهل هذه الرسالة وستبقى كلمة المرور كما هي.',
    footer: 'You received this because someone asked to reset the password for this email on Wasl.'
  },
  {
    file: 'confirm-signup.html',
    supabase: 'Confirm signup',
    subject: 'Confirm your email to set up Wasl',
    preheader: 'One step left: confirm your email and set up your company.',
    eyebrow: 'Your company account',
    title: 'Confirm your email',
    body: p(`You're one step away from setting up your company on <strong>Wasl</strong>. Confirm that <strong>{{ .Email }}</strong> is yours:`, 'margin-bottom:0;'),
    button: 'Confirm my email',
    after: small("Didn't sign up? Ignore this email and nothing will happen."),
    titleAr: 'أكّد بريدك الإلكتروني',
    bodyAr: p('بقيت خطوة واحدة لإعداد شركتك على <strong>وصل</strong>. أكّد أن هذا البريد يخصك.'),
    linkAr: 'تأكيد بريدي ←',
    afterAr: 'إذا لم تسجّل، تجاهل هذه الرسالة.',
    footer: 'You received this because this email was used to create a company account on Wasl.'
  },
  {
    file: 'change-email.html',
    supabase: 'Change email address',
    subject: 'Confirm your new Wasl email',
    preheader: 'Confirm the change to your sign-in email.',
    eyebrow: 'Account',
    title: 'Confirm your new email',
    body: p(`You asked to change your Wasl sign-in email from <strong>{{ .Email }}</strong> to <strong>{{ .NewEmail }}</strong>.`, 'margin-bottom:0;'),
    button: 'Confirm the change',
    after: small("Didn't ask for this? Ignore this email and tell your HR team."),
    titleAr: 'أكّد بريدك الجديد',
    bodyAr: p('طلبت تغيير البريد الذي تسجّل به الدخول إلى وصل.'),
    linkAr: 'تأكيد التغيير ←',
    afterAr: 'إذا لم تطلب ذلك، تجاهل هذه الرسالة وأبلغ فريق الموارد البشرية.',
    footer: 'You received this because a change of email was requested on Wasl.'
  }
];

const header = (e) => `<!--
  Wasl email: "${e.supabase}"   (made by build.mjs; edit there, then run: node supabase/email-templates/build.mjs)
  Paste into Supabase: Authentication -> Emails -> Templates -> "${e.supabase}"
    Subject:  ${e.subject}
    Body:     everything below this comment (use the "Source" view)
-->
`;

// Sample data for the preview page.
const sample = (html) =>
  html
    .replaceAll('{{ .ConfirmationURL }}', '#')
    .replace(/\{\{ if \.Data\.company_name \}\}<td[\s\S]*?\{\{ end \}\}/g, '')
    .replaceAll('{{ .Email }}', 'sara@wasl.app')
    .replaceAll('{{ .NewEmail }}', 'sara.haddad@wasl.app')
    .replace(/\{\{ if \.Data\.company_name \}\}\{\{ \.Data\.company_name \}\}\{\{ else \}\}[^{]*\{\{ end \}\}/g, 'Wasl')
    .replace(/\{\{ if \.Data\.invited_by \}\}\{\{ \.Data\.invited_by \}\}\{\{ else \}\}[^{]*\{\{ end \}\}/g, 'Fatima Al Mansoori');

const previews = [];
for (const e of EMAILS) {
  const html = layout(e);
  writeFileSync(join(HERE, e.file), header(e) + html);
  const body = html.slice(html.indexOf('<body'), html.indexOf('</body>') + 7).replace(/^<body[^>]*>/, '').replace('</body>', '');
  previews.push(`<section style="margin:0 auto 40px;max-width:640px;"><p style="font:bold 13px Arial;color:#7d7265;margin:0 0 6px 12px;">${e.supabase} · Subject: ${sample(e.subject)}</p>${sample(body)}</section>`);
  console.log('wrote', e.file);
}
writeFileSync(join(HERE, 'preview.html'), `<!doctype html><html><head><meta charset="utf-8"><title>Wasl emails · preview</title></head><body style="margin:0;padding:24px 0;background:#d9c9b6;">${previews.join('\n')}</body></html>`);
console.log('wrote preview.html');
