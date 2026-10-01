import test from 'node:test';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';
import { createMailer } from '../server/mailer.js';

test('typed mailer composes all account emails with the updated library without sending mail', async t => {
    // Real message composition, JSON transport only: no SMTP connections or mail.
    const transport = nodemailer.createTransport({ jsonTransport: true });
    let options;
    t.mock.method(nodemailer, 'createTransport', value => { options = value; return transport; });
    const mailer = createMailer({ mailEnabled: true, appOrigin: 'https://guide.example', smtp: {
        host: 'smtp.example.invalid', port: 587, secure: false,
        user: 'fixture', pass: 'fixture-not-a-real-password', from: 'Guide <no-reply@example.test>'
    } });
    assert.equal(mailer.configured, true);
    assert.equal(options.requireTLS, true);
    assert.equal(options.tls.minVersion, 'TLSv1.2');
    for (const language of ['ru', 'en', 'jp', 'unsupported']) {
        for (const method of ['sendVerification', 'sendPasswordReset', 'sendPasswordChanged']) {
            const result = await mailer[method]({ email: 'visitor@example.test', language, token: 'test&<token>' });
            const message = JSON.parse(result.message);
            assert.deepEqual(result.envelope.to, ['visitor@example.test']);
            assert.ok(message.subject && message.text && message.html);
            assert.doesNotMatch(message.html, /test&<token>/);
            if (method === 'sendPasswordReset') assert.match(message.text, /\/api\/auth\/password-reset\/prepare\?token=test%26%3Ctoken%3E/);
            if (method === 'sendVerification') assert.match(message.text, /\/api\/auth\/verify-email\?token=test%26%3Ctoken%3E/);
        }
    }
    transport.close();
});

test('unconfigured mailer never claims delivery', async () => {
    const mailer = createMailer({ mailEnabled: false });
    assert.equal(mailer.configured, false);
    for (const method of ['sendVerification', 'sendPasswordReset', 'sendPasswordChanged']) await assert.rejects(mailer[method](), /not configured/);
});
