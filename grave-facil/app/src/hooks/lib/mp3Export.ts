import { Mp3Encoder } from 'lamejs';

export const exportToMp3 = (audioBuffer: AudioBuffer, kbps: number = 128): Blob => {
  const sampleRate = audioBuffer.sampleRate;
  const channels = audioBuffer.numberOfChannels;
  const encoder = new Mp3Encoder(channels, sampleRate, kbps);
  
  // Alteração: Tipagem explícita como BlobPart
  const mp3Data: BlobPart[] = [];

  const left = audioBuffer.getChannelData(0);
  const right = channels > 1 ? audioBuffer.getChannelData(1) : left;

  const leftInt16 = convertFloat32ToInt16(left);
  const rightInt16 = convertFloat32ToInt16(right);

  const sampleBlockSize = 1152;
  
  for (let i = 0; i < leftInt16.length; i += sampleBlockSize) {
    const leftChunk = leftInt16.subarray(i, i + sampleBlockSize);
    const rightChunk = rightInt16.subarray(i, i + sampleBlockSize);
    const mp3buf = encoder.encodeBuffer(leftChunk, rightChunk);
    
    if (mp3buf.length > 0) {
      // Convertemos para um novo Uint8Array para "desvincular" 
      // de possíveis SharedArrayBuffers problemáticos
      mp3Data.push(new Uint8Array(mp3buf));
    }
  }

  const endBuf = encoder.flush();
  if (endBuf.length > 0) {
    mp3Data.push(new Uint8Array(endBuf));
  }

  // Agora o TypeScript aceitará mp3Data como BlobPart[]
  return new Blob(mp3Data, { type: 'audio/mpeg' });
};

function convertFloat32ToInt16(buffer: Float32Array): Int16Array {
  let l = buffer.length;
  const buf = new Int16Array(l);
  while (l--) {
    const s = Math.max(-1, Math.min(1, buffer[l]));
    buf[l] = s < 0 ? s * 0x8000 : s * 0x7FFF;
  }
  return buf;
}