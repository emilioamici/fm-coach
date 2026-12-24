/**
 * Registrazione di un messaggio vocale e conversione in WAV mono a 16 kHz. Ogni telefono registra a modo suo (Safari in MP4, gli altri
 * in WebM): convertendo qui il servizio di trascrizione riceve sempre lo stesso formato.
 */
export const MAX_VOICE_SECONDS = 60
const RATE = 16_000

export const voiceSupported = () => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

export interface Recording {
  /** Ferma il microfono e restituisce la registrazione. */
  stop: () => Promise<Blob>
  /** Ferma il microfono e butta via tutto. */
  cancel: () => void
}

/** Chiede il microfono e comincia a registrare. Lancia l'errore di getUserMedia se il permesso manca. */
export const startRecording = async (): Promise<Recording> => {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } })
  const release = () => stream.getTracks().forEach((x) => x.stop())
  try {
    const rec = new MediaRecorder(stream)
    const chunks: Blob[] = []
    rec.ondataavailable = (ev) => { if (ev.data.size) chunks.push(ev.data) }
    // vale anche se il telefono interrompe da solo la registrazione (telefonata, schermo spento)
    const ended = new Promise<void>((resolve) => { rec.onstop = () => { release(); resolve() } })
    rec.start()
    const halt = () => { if (rec.state !== 'inactive') rec.stop(); else release() }
    return {
      stop: async () => { halt(); await ended; return new Blob(chunks, { type: rec.mimeType }) },
      cancel: halt,
    }
  } catch (e) { release(); throw e }
}

/** Campioni (da -1 a 1) → file WAV a 16 bit. */
export const encodeWav = (samples: Float32Array): Uint8Array => {
  const v = new DataView(new ArrayBuffer(44 + samples.length * 2))
  const tag = (at: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)) }
  tag(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); tag(8, 'WAVE')
  tag(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true)
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true)
  tag(36, 'data'); v.setUint32(40, samples.length * 2, true)
  samples.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 0x7fff, true))
  return new Uint8Array(v.buffer)
}

export const toBase64 = (bytes: Uint8Array): string => {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

/** Registrazione → WAV in base64, tagliato al minuto. `null` se è vuota o troppo corta per contenere una parola. */
export const toWavBase64 = async (blob: Blob): Promise<string | null> => {
  if (!blob.size) return null
  const ctx = new AudioContext()
  let audio: AudioBuffer
  try { audio = await ctx.decodeAudioData(await blob.arrayBuffer()) } finally { void ctx.close() }
  if (audio.duration < 0.4) return null
  const off = new OfflineAudioContext(1, Math.ceil(Math.min(audio.duration, MAX_VOICE_SECONDS) * RATE), RATE)
  const src = off.createBufferSource()
  src.buffer = audio
  src.connect(off.destination)
  src.start()
  return toBase64(encodeWav((await off.startRendering()).getChannelData(0)))
}
