import test from 'node:test';
import assert from 'node:assert/strict';
import { localPhone, smsText, smsSender, smsConfigured, sendSms } from '../lib/booking/sms.js';
import { remindChannel, autoPreview } from '../lib/booking/reminders.js';

const appt = { name: 'דנה כהן', serviceName: 'רפלקסולוגיה', date: '2026-12-21', startMin: 600, phone: '052-1234567', token: 't' };
const clear = () => { for (const k of ['SMS_USER', 'SMS_TOKEN', 'SMS_SENDER', 'SMS_TEST']) delete process.env[k]; };
const setup = () => { process.env.SMS_USER = 'u'; process.env.SMS_TOKEN = 'tok'; process.env.SMS_SENDER = 'DebyM'; };

test('phone and text', () => {
  assert.equal(localPhone('052-1234567'), '0521234567');
  assert.equal(localPhone('+972 52 123 4567'), '0521234567');
  assert.equal(localPhone('972521234567'), '0521234567');
  const t = smsText(appt, 'https://x/booking/tor/?id=t');
  assert.match(t, /^היי דנה, תזכורת: מחר, יום שני, 21 בדצמבר, בשעה 10:00 יש לך רפלקסולוגיה\./);
  assert.match(t, /לאישור הגעה, הזזה או ביטול: https:\/\/x\/booking\/tor\/\?id=t/);
});

test('sender name rules and channel choice', () => {
  clear();
  assert.equal(smsConfigured(), false);
  assert.equal(remindChannel(), null);
  process.env.SMS_SENDER = 'דבי'; assert.equal(smsSender(), '');           // 019 takes English letters and digits only
  process.env.SMS_SENDER = 'TwelveLetter'; assert.equal(smsSender(), '');   // more than 11
  setup();
  assert.equal(smsConfigured(), true);
  assert.equal(remindChannel(), 'sms');
  delete process.env.SMS_TOKEN;
  assert.equal(remindChannel(), null);
  clear();
  assert.match(autoPreview(appt, 'L'), /^היי דנה, תזכורת/);                 // before anything is connected: the SMS text
});

test('sendSms: request to 019 and how answers are read', async () => {
  clear(); setup();
  const calls = [];
  const real = globalThis.fetch;
  let answer = { status: 0, message: 'SMS will be sent', shipment_id: '77' };
  globalThis.fetch = async (url, init) => { calls.push([url, init]); return new Response(JSON.stringify(answer), { status: 200 }); };
  try {
    assert.deepEqual(await sendSms('052-1234567', 'שלום'), { ok: true, id: '77' });
    const [url, init] = calls[0];
    assert.equal(url, 'https://019sms.co.il/api');
    assert.equal(init.headers.Authorization, 'Bearer tok');
    assert.deepEqual(JSON.parse(init.body), { sms: { user: { username: 'u' }, source: 'DebyM', destinations: { phone: [{ _: '0521234567' }] }, message: 'שלום' } });

    process.env.SMS_TEST = '1';
    await sendSms('0521234567', 'x');
    assert.equal(calls[1][0], 'https://019sms.co.il/api/test');

    answer = { status: 4, message: 'Not enough credit' };
    assert.deepEqual(await sendSms('0521234567', 'x'), { ok: false, error: 'Not enough credit' });

    globalThis.fetch = async () => { throw new Error('down'); };
    assert.deepEqual(await sendSms('0521234567', 'x'), { ok: false, error: 'net' });

    clear();
    assert.deepEqual(await sendSms('0521234567', 'x'), { ok: false, error: 'not_configured' });
  } finally { globalThis.fetch = real; clear(); }
});
