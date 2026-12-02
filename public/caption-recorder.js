/* Capture independent PCM/WAV clips on the audio thread, without tab timers. */
const pauseSamples = Math.round(sampleRate * 0.35);
const minimumClipSamples = Math.round(sampleRate * 0.9);
const leadingAudioSamples = Math.round(sampleRate * 0.2);
const maximumClipSamples = Math.round(sampleRate * 4);
const quietPower = 0.006 ** 2;

class CaptionRecorder extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = new Int16Array(maximumClipSamples);
    this.length = 0;
    this.hasSpeech = false;
    this.quietSamples = 0;
    this.stopped = false;
    this.port.onmessage = ({ data }) => {
      if (data !== "stop") return;
      this.stopped = true;
      this.publish();
      this.port.postMessage("stopped");
    };
  }

  keepLeadingAudio() {
    const keep = Math.min(this.length, leadingAudioSamples);
    this.samples.copyWithin(0, this.length - keep, this.length);
    this.length = keep;
  }

  publish() {
    if (!this.hasSpeech) return;
    const bytes = this.length * 2;
    const wav = new ArrayBuffer(44 + bytes);
    const header = new DataView(wav);
    header.setUint32(0, 0x52494646); // RIFF
    header.setUint32(4, 36 + bytes, true);
    header.setUint32(8, 0x57415645); // WAVE
    header.setUint32(12, 0x666d7420); // fmt
    header.setUint32(16, 16, true);
    header.setUint16(20, 1, true); // PCM
    header.setUint16(22, 1, true); // Mono
    header.setUint32(24, sampleRate, true);
    header.setUint32(28, sampleRate * 2, true);
    header.setUint16(32, 2, true);
    header.setUint16(34, 16, true);
    header.setUint32(36, 0x64617461); // data
    header.setUint32(40, bytes, true);
    for (let i = 0; i < this.length; i++) {
      header.setInt16(44 + i * 2, this.samples[i], true);
    }
    this.length = 0;
    this.hasSpeech = false;
    this.quietSamples = 0;
    this.port.postMessage(wav, [wav]);
  }

  process(inputs) {
    if (this.stopped) return false;
    const mono = inputs[0]?.[0];
    if (!mono) return true;
    let power = 0;
    for (const value of mono) power += value * value;
    const quiet = power < quietPower * mono.length;

    if (!quiet && !this.hasSpeech) this.keepLeadingAudio();
    for (const value of mono) {
      this.hasSpeech ||= !quiet;
      this.samples[this.length++] = Math.round(Math.max(-1, Math.min(1, value)) * 32767);

      if (this.length === maximumClipSamples) {
        if (this.hasSpeech) this.publish();
        else this.keepLeadingAudio();
      }
    }

    if (this.hasSpeech) {
      this.quietSamples = quiet ? this.quietSamples + mono.length : 0;
      if (this.length >= minimumClipSamples && this.quietSamples >= pauseSamples) this.publish();
    }
    // Output buffers stay silent. The microphone is never played back.
    return true;
  }
}

registerProcessor("caption-recorder", CaptionRecorder);
