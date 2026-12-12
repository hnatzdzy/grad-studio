// Bytes served by the probe fixture. Imported by the server and by the driver's domain assertions.
import { Buffer } from 'node:buffer';

// Synthetic JPEG-shaped bytes (SOI, APP0 "JFIF", filler, EOI). Not a decodable picture: the probe
// only needs bytes that start like a JPEG, so that no repository image is copied or printed.
export const JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
  0x00, 0x01, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43, 0x00, 0x08, 0x06, 0x06, 0x07, 0x06, 0x05, 0x08,
  0xff, 0xd9,
]);
export const OTHER_JPEG = Buffer.from([...JPEG.subarray(0, 20), 0x42, 0x42, 0x42, 0xff, 0xd9]);

const event = (start, end, kind, summary, location) =>
  [
    'BEGIN:VEVENT',
    `UID:GS-1020-${kind}@gradstudio.local`,
    'DTSTAMP:20261023T070000Z',
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${summary}`,
    `LOCATION:${location}`,
    'END:VEVENT',
  ].join('\r\n');

export const ICS =
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GradStudio//Booking Calendar Probe//VI',
    'CALSCALE:GREGORIAN',
    event('20261017T023000Z', '20261017T043000Z', 'shoot', 'GS-1020: Chụp ảnh', 'Phòng A'),
    'END:VCALENDAR',
  ].join('\r\n') + '\r\n';

// Same shape, wrong instant: what only a domain test can see.
export const ICS_WRONG = ICS.replace('DTSTART:20261017T023000Z', 'DTSTART:20261017T093000Z');
