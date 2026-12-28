// The app's log: what happens when nobody watches, and every failure, as one
// line that says what and why, without personal data.

import pino from 'pino';

export const log = pino({ browser: { asObject: true } });
