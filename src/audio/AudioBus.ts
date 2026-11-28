/**
 * Dwie magistrale: muzyka i efekty. Głośność bierze z ustawień.
 * Klik menu jest generowany, więc szkic nie potrzebuje plików.
 * Prawdziwą pętlę podłączysz przez playMusic('assets/music/menu.ogg').
 */
export class AudioBus {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicSource: AudioBufferSourceNode | null = null;

  constructor(private readonly volumeOf: (bus: 'music' | 'sfx') => number) {}

  applyVolumes() {
    if (!this.musicGain || !this.sfxGain) return;
    this.musicGain.gain.value = this.volumeOf('music');
    this.sfxGain.gain.value = this.volumeOf('sfx');
  }

  click() {
    const ctx = this.ensure();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    this.applyVolumes();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(330, now + 0.05);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  async playMusic(url: string): Promise<void> {
    const ctx = this.ensure();
    if (ctx.state === 'suspended') await ctx.resume();
    this.stopMusic();

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Nie udało się wczytać muzyki: ${url}`);
    }
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(this.musicGain!);
    source.start();
    this.musicSource = source;
  }

  stopMusic() {
    if (!this.musicSource) return;
    try {
      this.musicSource.stop();
    } catch {
      // Źródło mogło już być zatrzymane.
    }
    this.musicSource.disconnect();
    this.musicSource = null;
  }

  private ensure(): AudioContext {
    if (this.ctx && this.musicGain && this.sfxGain) return this.ctx;
    const ctx = new AudioContext();
    const music = ctx.createGain();
    const sfx = ctx.createGain();
    music.connect(ctx.destination);
    sfx.connect(ctx.destination);
    this.ctx = ctx;
    this.musicGain = music;
    this.sfxGain = sfx;
    this.applyVolumes();
    return ctx;
  }
}
