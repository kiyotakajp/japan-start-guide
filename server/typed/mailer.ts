import nodemailer from "nodemailer";
import type { AppConfig } from "./config.js";

interface MessageContent { title: string; text: string; button?: string; url?: string }
interface TokenMail { email: string; language: string; token: string }
interface AccountMail { email: string; language: string }
export interface Mailer {
    configured: boolean;
    verify(): Promise<unknown>;
    sendVerification(message: TokenMail): Promise<unknown>;
    sendPasswordReset(message: TokenMail): Promise<unknown>;
    sendPasswordChanged(message: AccountMail): Promise<unknown>;
}

const escapeHtml = (value: unknown) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
})[character] ?? character);

const copy = {
    ru: {
        verifySubject: "Подтвердите email — Japan Start Guide",
        verifyTitle: "Подтвердите адрес электронной почты",
        verifyText: "Нажмите кнопку, чтобы активировать личный кабинет. Ссылка действует ограниченное время.",
        verifyButton: "Подтвердить email",
        resetSubject: "Восстановление пароля — Japan Start Guide",
        resetTitle: "Создайте новый пароль",
        resetText: "Мы получили запрос на восстановление пароля. Если это были не вы, просто проигнорируйте письмо.",
        resetButton: "Сбросить пароль",
        changedSubject: "Пароль изменён — Japan Start Guide",
        changedTitle: "Пароль успешно изменён",
        changedText: "Все предыдущие сессии завершены. Если это были не вы, немедленно свяжитесь с поддержкой."
    },
    en: {
        verifySubject: "Confirm your email — Japan Start Guide",
        verifyTitle: "Confirm your email address",
        verifyText: "Use the button below to activate your account. The link is available for a limited time.",
        verifyButton: "Confirm email",
        resetSubject: "Reset your password — Japan Start Guide",
        resetTitle: "Create a new password",
        resetText: "We received a password reset request. If it was not you, you can ignore this email.",
        resetButton: "Reset password",
        changedSubject: "Password changed — Japan Start Guide",
        changedTitle: "Your password was changed",
        changedText: "All previous sessions were closed. Contact support immediately if this was not you."
    },
    jp: {
        verifySubject: "メールアドレスの確認 — Japan Start Guide",
        verifyTitle: "メールアドレスを確認してください",
        verifyText: "下のボタンを押してアカウントを有効にしてください。リンクには有効期限があります。",
        verifyButton: "メールを確認",
        resetSubject: "パスワードの再設定 — Japan Start Guide",
        resetTitle: "新しいパスワードを設定",
        resetText: "パスワード再設定のリクエストを受け付けました。心当たりがない場合は、このメールを無視してください。",
        resetButton: "パスワードを再設定",
        changedSubject: "パスワード変更完了 — Japan Start Guide",
        changedTitle: "パスワードを変更しました",
        changedText: "以前のセッションはすべて終了しました。心当たりがない場合は、すぐにサポートへご連絡ください。"
    }
};

const messageHtml = ({ title, text, button, url }: MessageContent) => `<!doctype html>
<html><body style="margin:0;background:#f6f1ec;color:#241c19;font-family:Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;padding:36px 20px">
<div style="background:#fff;border:1px solid #eaded6;border-radius:18px;padding:32px">
<p style="margin:0 0 12px;color:#b3262d;font-weight:700">JAPAN START GUIDE</p>
<h1 style="margin:0 0 16px;font-size:26px">${escapeHtml(title)}</h1>
<p style="margin:0 0 24px;line-height:1.6">${escapeHtml(text)}</p>
${url ? `<a href="${escapeHtml(url)}" style="display:inline-block;background:#b3262d;color:#fff;text-decoration:none;font-weight:700;padding:13px 20px;border-radius:10px">${escapeHtml(button)}</a>` : ""}
</div></div></body></html>`;

export function createMailer(config: Pick<AppConfig, "mailEnabled" | "smtp" | "appOrigin">): Mailer {
    if (!config.mailEnabled) {
        return {
            configured: false,
            async verify() {},
            async sendVerification() { throw new Error("Email delivery is not configured"); },
            async sendPasswordReset() { throw new Error("Email delivery is not configured"); },
            async sendPasswordChanged() { throw new Error("Email delivery is not configured"); }
        };
    }

    const transport = nodemailer.createTransport({
        pool: true,
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.secure,
        requireTLS: !config.smtp.secure,
        auth: { user: config.smtp.user, pass: config.smtp.pass },
        tls: { minVersion: "TLSv1.2" },
        connectionTimeout: 15_000,
        greetingTimeout: 10_000,
        socketTimeout: 30_000
    });

    const send = ({ to, subject, title, text, button = "", url = "" }: MessageContent & { to: string; subject: string }) => transport.sendMail({
        from: config.smtp.from,
        to,
        subject,
        text: `${title}\n\n${text}${url ? `\n\n${url}` : ""}`,
        html: messageHtml({ title, text, button, url })
    });

    return {
        configured: true,
        verify: () => transport.verify(),
        sendVerification({ email, language, token }) {
            const content = language === "en" || language === "jp" ? copy[language] : copy.ru;
            const url = `${config.appOrigin}/api/auth/verify-email?token=${encodeURIComponent(token)}`;
            return send({
                to: email,
                subject: content.verifySubject,
                title: content.verifyTitle,
                text: content.verifyText,
                button: content.verifyButton,
                url
            });
        },
        sendPasswordReset({ email, language, token }) {
            const content = language === "en" || language === "jp" ? copy[language] : copy.ru;
            const url = `${config.appOrigin}/api/auth/password-reset/prepare?token=${encodeURIComponent(token)}`;
            return send({
                to: email,
                subject: content.resetSubject,
                title: content.resetTitle,
                text: content.resetText,
                button: content.resetButton,
                url
            });
        },
        sendPasswordChanged({ email, language }) {
            const content = language === "en" || language === "jp" ? copy[language] : copy.ru;
            return send({
                to: email,
                subject: content.changedSubject,
                title: content.changedTitle,
                text: content.changedText
            });
        }
    };
}
