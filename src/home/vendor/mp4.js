// A small MP4 writer, written for this site (ours, nothing to license): one H.264 track and one ready-made AAC track.
// The index goes before the pictures ("faststart"), so WhatsApp and browsers can start playing before the whole file is in.
const u16 = n => [n >>> 8 & 255, n & 255];
const u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
const text = s => [...s].map(c => c.charCodeAt(0));
const zeros = n => new Array(n).fill(0);
/** A box is its size, its four-letter name and whatever is inside it (byte arrays and other boxes). */
function box(name, ...inside) {
  const size = inside.reduce((n, part) => n + part.length, 8), out = new Uint8Array(size);
  out.set(u32(size)); out.set(text(name), 4);
  let at = 8; for (const part of inside) { out.set(part, at); at += part.length; }
  return out;
}
const full = (name, version, flags, ...inside) => box(name, [version, ...u32(flags).slice(1)], ...inside);
const table = (name, rows) => full(name, 0, 0, u32(rows.length), rows.flatMap(row => row.flatMap(u32)));
const MATRIX = [65536, 0, 0, 0, 65536, 0, 0, 0, 1073741824].flatMap(u32), MS = 1000;

/** The AAC frames inside an .aac file (ADTS), and the two bytes a player needs to decode them. */
export function readAac(buffer) {
  const data = new Uint8Array(buffer), frames = [];
  let config, rate, channels;
  for (let at = 0; at + 7 <= data.length && data[at] === 255 && data[at + 1] >> 4 === 15;) {
    const size = (data[at + 3] & 3) << 11 | data[at + 4] << 3 | data[at + 5] >> 5, skip = data[at + 1] & 1 ? 7 : 9;
    if (!config) {
      const kind = (data[at + 2] >> 6) + 1, speed = data[at + 2] >> 2 & 15; channels = (data[at + 2] & 1) << 2 | data[at + 3] >> 6;
      config = [kind << 3 | speed >> 1, (speed & 1) << 7 | channels << 3];
      rate = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000][speed];
    }
    if (size <= skip) break;
    frames.push(data.subarray(at + skip, at + size)); at += size;
  }
  if (!frames.length) throw new Error('No sound in the track');
  return { frames, config, rate, channels };
}

/** The colours the encoder really used. Without this, players guess and the brand colour shifts. */
function colour(space) {
  const pick = (map, key) => map[key] ?? 2;
  if (!space?.matrix) return [];
  return [box('colr', text('nclx'), u16(pick({ bt709: 1, bt470bg: 5, smpte170m: 6, bt2020: 9 }, space.primaries)),
    u16(pick({ bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 }, space.transfer)), u16(pick({ rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 }, space.matrix)), [space.fullRange ? 128 : 0])];
}

/**
 * Parts of an MP4, ready for new Blob(parts).
 * video: { width, height, fps, config (avcC bytes), space, frames: [{ data, key, at }] } in the order they came out of the
 * encoder, where `at` is the place of the picture in the film. audio: what readAac returned; its first frame is only the
 * encoder warming up, so playing starts after it.
 */
export function mp4({ video, audio }) {
  const TICK = 512, scale = video.fps * TICK, seconds = video.frames.length / video.fps, long = Math.round(seconds * MS);
  const sound = audio.frames.slice(0, Math.ceil(seconds * audio.rate / 1024) + 1);
  // Half a second of pictures, then the half second of sound that goes with them, and so on.
  const order = [], step = Math.round(video.fps / 2);
  for (let v = 0, a = 0; v < video.frames.length; v += step) {
    const pictures = video.frames.slice(v, v + step).map(f => f.data), last = v + step >= video.frames.length;
    const until = last ? sound.length : Math.ceil((v + step) / video.fps * audio.rate / 1024) + 1, sounds = sound.slice(a, until);
    order.push({ track: 0, parts: pictures }); if (sounds.length) order.push({ track: 1, parts: sounds }); a = until;
  }
  const weigh = parts => parts.reduce((n, p) => n + p.length, 0);
  // Some encoders reorder pictures. Each one then says how far its showing is from its decoding.
  const late = video.frames.map((f, n) => f.at - n), early = Math.min(...late), shuffled = late.some(Boolean);

  const track = (n, id, media, start, scaleOf, count, handler, header, entry, times, extra, samples) => {
    let place = media; const starts = [], runs = [];
    for (const chunk of order) { if (chunk.track === n) { starts.push([place]); runs.push([starts.length, chunk.parts.length, 1]); } place += weigh(chunk.parts); }
    return box('trak',
      full('tkhd', 0, 3, u32(0), u32(0), u32(id), u32(0), u32(long), zeros(8), u16(0), u16(0), u16(n ? 256 : 0), u16(0), MATRIX, u32(n ? 0 : video.width * 65536), u32(n ? 0 : video.height * 65536)),
      box('edts', full('elst', 0, 0, u32(1), u32(long), u32(start), u16(1), u16(0))),
      box('mdia', full('mdhd', 0, 0, u32(0), u32(0), u32(scaleOf), u32(count), u16(0x55c4), u16(0)), full('hdlr', 0, 0, u32(0), text(handler), zeros(12), text('LA webs'), [0]),
        box('minf', header, box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
          box('stbl', full('stsd', 0, 0, u32(1), entry), table('stts', times), ...extra, table('stsc', runs), full('stsz', 0, 0, u32(0), u32(samples.length), samples.flatMap(s => u32(s.length))), table('stco', starts)))));
  };
  const picture = box('avc1', zeros(6), u16(1), zeros(16), u16(video.width), u16(video.height), u32(72 << 16), u32(72 << 16), u32(0), u16(1), zeros(32), u16(24), u16(65535), box('avcC', video.config), ...colour(video.space));
  const rate = Math.round(weigh(sound) * 8 / seconds), tag = (id, body) => [id, body.length, ...body];
  const voice = box('mp4a', zeros(6), u16(1), zeros(8), u16(audio.channels), u16(16), u32(0), u32(audio.rate * 65536),
    full('esds', 0, 0, tag(3, [...u16(2), 0, ...tag(4, [64, 21, 0, 0, 0, ...u32(rate), ...u32(rate), ...tag(5, audio.config)]), ...tag(6, [2])])));
  const keys = video.frames.flatMap((f, n) => f.key ? [[n + 1]] : []);

  const index = media => box('moov',
    full('mvhd', 0, 0, u32(0), u32(0), u32(MS), u32(long), u32(65536), u16(256), zeros(10), MATRIX, zeros(24), u32(3)),
    track(0, 1, media, -early * TICK, scale, video.frames.length * TICK, 'vide', full('vmhd', 0, 1, zeros(8)), picture, [[video.frames.length, TICK]],
      [table('stss', keys), ...(shuffled ? [table('ctts', late.map(n => [1, (n - early) * TICK]))] : [])], video.frames.map(f => f.data)),
    track(1, 2, media, 1024, audio.rate, sound.length * 1024, 'soun', full('smhd', 0, 0, zeros(4)), voice, [[sound.length, 1024]], [], sound));
  const kind = box('ftyp', text('isom'), u32(512), text('isomiso2avc1mp41'));
  const media = kind.length + index(0).length + 8;             // where the first picture will be; the index is the same size either way
  return [kind, index(media), new Uint8Array([...u32(8 + weigh(order.flatMap(o => o.parts))), ...text('mdat')]), ...order.flatMap(o => o.parts)];
}
