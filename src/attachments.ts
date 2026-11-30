/**
 * Files sent with a direct question or its answer: a voice note, a photo, a PDF. What a file is, Klatsch reads from
 * its first bytes and never from the name or the browser's word for it; anything else is refused. Small, few, and
 * gone with the question after 14 days.
 */

export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
export const ATTACHMENTS_PER_SIDE = 3;
export const ATTACHMENT_BYTES_PER_DAY = 25 * 1024 * 1024;

export interface AttachmentKind {
  mime: string;
  kind: 'image' | 'audio' | 'pdf';
}

const at = (bytes: Uint8Array, offset: number, text: string) => [...text].every((ch, i) => bytes[offset + i] === ch.charCodeAt(0));

/** The file's real type from its first bytes, or undefined when it is not one Klatsch takes. */
export function sniff(bytes: Uint8Array): AttachmentKind | undefined {
  if (bytes.length < 12) return undefined;
  if (bytes[0] === 0x89 && at(bytes, 1, 'PNG')) return { mime: 'image/png', kind: 'image' };
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { mime: 'image/jpeg', kind: 'image' };
  if (at(bytes, 0, 'GIF8')) return { mime: 'image/gif', kind: 'image' };
  if (at(bytes, 0, 'RIFF') && at(bytes, 8, 'WEBP')) return { mime: 'image/webp', kind: 'image' };
  if (at(bytes, 0, '%PDF-')) return { mime: 'application/pdf', kind: 'pdf' };
  // MP3: an ID3 tag, or an MPEG-1 Layer III frame header (FF FB, FF FA, FF F3, FF F2).
  if (at(bytes, 0, 'ID3') || (bytes[0] === 0xff && [0xfb, 0xfa, 0xf3, 0xf2].includes(bytes[1]!))) return { mime: 'audio/mpeg', kind: 'audio' };
  if (at(bytes, 0, 'OggS')) return { mime: 'audio/ogg', kind: 'audio' };
  if (at(bytes, 0, 'RIFF') && at(bytes, 8, 'WAVE')) return { mime: 'audio/wav', kind: 'audio' };
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return { mime: 'audio/webm', kind: 'audio' };
  // ISO media (a phone's voice memo: M4A on iPhones, isom or mp42 on many Android phones). These brands can also
  // hold video; the file is served as audio/mp4, sandboxed, which a browser plays as sound or not at all.
  if (at(bytes, 4, 'ftyp')) {
    const brand = String.fromCharCode(...bytes.subarray(8, 12));
    // iso5/iso6/mp41: what a browser's own recorder writes (Safari's voice notes).
    // A video track ('vide' handler) is not a voice note: refused, since it would be served and counted as audio.
    if (['M4A ', 'M4B ', 'mp42', 'mp41', 'isom', 'iso5', 'iso6', 'dash'].includes(brand) && !hasVideoTrack(bytes)) return { mime: 'audio/mp4', kind: 'audio' };
  }
  return undefined;
}

/** Whether an ISO media file declares a video track: a 'hdlr' box whose handler type is 'vide'. */
function hasVideoTrack(bytes: Uint8Array): boolean {
  const text = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('latin1');
  for (let at = text.indexOf('hdlr'); at !== -1; at = text.indexOf('hdlr', at + 4)) if (text.slice(at + 12, at + 16) === 'vide') return true;
  return false;
}

/** A file name to show: printable, short, no path; the type's own extension when it had none. */
export function cleanName(name: string, kind: AttachmentKind): string {
  const base = name.split(/[\\/]/).pop() ?? '';
  const printable = [...base.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}"]/gu, '').trim()].slice(0, 80).join('');
  const fallback = { image: 'image', audio: 'voice note', pdf: 'document' }[kind.kind];
  // The extension is always the one of the type read from the bytes: a PDF named "Invoice.hta" saves as Invoice.pdf,
  // so a file that is two things at once never opens as the other one on someone's computer.
  const stem = (printable || fallback).replace(/\.[^.]{1,12}$/, '') || fallback;
  return `${stem}.${EXTENSIONS[kind.mime] ?? 'bin'}`;
}

const EXTENSIONS: Record<string, string> = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'application/pdf': 'pdf',
  'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/webm': 'webm', 'audio/mp4': 'm4a',
};
