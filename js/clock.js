// The ONE clock of a session. Every time the app writes down (event log, each recorded file's start and stop, each
// skeleton line, each snapshot) is "ms": milliseconds since the page opened, from performance.now() (monotonic:
// it never jumps when the computer's wall clock is corrected). Wall time of any ms = PAGE_OPENED + ms.
const T0 = performance.now();
export const PAGE_OPENED = new Date(performance.timeOrigin + T0).toISOString();
export const ms = () => Math.round(performance.now() - T0);
