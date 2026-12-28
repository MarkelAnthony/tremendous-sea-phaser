import Phaser from "phaser";
import type { RileyStance } from "../RileyBlockAura";

export const SUPPORT_CARDS = ["Whirlwind Focus", "Embrace the Chaos", "Immovable", "Harmony's Lecture", "Harmony's Refrain", "Second Breath", "Moment of Clarity", "Clarity's Turn", "Encore for the Captain", "Amp's Feedback", "Unbroken Focus", "Above Time", "Four Sword Style - Blood Feud"] as const;
export type SupportCard = typeof SUPPORT_CARDS[number];
export interface Cue {
  card: SupportCard;
  stance: RileyStance;
  hpCost?: number;
  healed?: number;
  debuffs?: boolean;
  destination?: RileyStance;
  complete?: () => void;
}
interface Running { cue: Cue; ms: number; duration: number; peak: boolean; costShown: boolean }
/** Approved effects. All marks use the sprite's unchanged native pixel grid.
 * Only the host changes stance/plays the already-approved entry or attacks, after completion.
 */
export class RileySupportEffects {
  readonly rear: Phaser.GameObjects.Image;
  readonly front: Phaser.GameObjects.Image;
  readonly history: string[] = [];
  readonly queue: Cue[] = [];
  private running: Running | null = null;
  private readonly back: CanvasRenderingContext2D;
  private readonly fore: CanvasRenderingContext2D;
  private immovable: boolean = false;
  private fracture: number = 900;
  private expiry: number = 900;
  private amp: boolean = false;
  private ampFlash: number = 900;
  private powers = new Set<string>();
  onPeak: (cue: Cue) => void = () => {};
  onStart: (cue: Cue) => void = () => {};
  onCost: (cue: Cue) => void = () => {};
  constructor(scene: Phaser.Scene, private readonly sprite: Phaser.GameObjects.Sprite, private readonly attackBusy: () => boolean, id: string) {
    const create = (suffix: string): [Phaser.GameObjects.Image, CanvasRenderingContext2D] => {
      const tex = scene.textures.createCanvas(`${id}-${suffix}`, 192, 192)!;
      tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
      const context = (tex.getSourceImage() as HTMLCanvasElement).getContext("2d", { willReadFrequently: true })!;
      context.imageSmoothingEnabled = false;
      return [scene.add.image(sprite.x, sprite.y, tex.key).setOrigin(.5, 1).setScale(1.35), context];
    };
    [this.rear, this.back] = create("rear"); [this.front, this.fore] = create("front");
    this.rear.setDepth(sprite.depth - 1); this.front.setDepth(sprite.depth + 1);
  }
  enqueue(cue: Cue): void { this.queue.push(cue); this.history.push(`queued:${cue.card}`); }
  get busy(): boolean { return !!this.running || this.queue.length > 0; }
  get state(): object { return { card: this.running?.cue.card ?? null, ms: Math.round(this.running?.ms ?? 0), queued: this.queue.map(q => q.card), immovable: this.immovable, amp: this.amp, powers: [...this.powers], history: this.history.slice(-20) }; }
  negate(): void { if (!this.immovable) return; this.immovable = false; this.fracture = 0; this.history.push("immovable:negated"); }
  expire(): void { if (!this.immovable) return; this.immovable = false; this.expiry = 0; this.history.push("immovable:expired-unused"); }
  consumeAmp(): void { if (!this.amp) return; this.amp = false; this.ampFlash = 0; this.history.push("amp:consumed"); }
  reset(): void { this.running = null; this.queue.length = 0; this.immovable = false; this.amp = false; this.powers.clear(); this.fracture = this.expiry = this.ampFlash = 900; }
  update(delta: number): void {
    this.fracture += delta; this.expiry += delta; this.ampFlash += delta;
    if (!this.running && this.queue.length && !this.attackBusy()) {
      const cue = this.queue.shift()!;
      // Preserve attack sequencing, but switch idles without an interim effect.
      if (cue.card === "Whirlwind Focus") {
        this.history.push("idle-switch:Whirlwind Focus");
        cue.complete?.();
        return;
      }
      const duration = cue.card === "Embrace the Chaos" ? 160 : ["Encore for the Captain", "Unbroken Focus", "Above Time", "Four Sword Style - Blood Feud"].includes(cue.card) ? 1000 : 700;
      this.running = { cue, ms: 0, duration: duration + (cue.hpCost !== undefined && cue.card !== "Encore for the Captain" && cue.card !== "Embrace the Chaos" ? 160 : 0), peak: false, costShown: false };
      this.history.push(`start:${cue.card}`); this.onStart(cue);
    }
    this.back.clearRect(0, 0, 192, 192); this.fore.clearRect(0, 0, 192, 192);
    this.rear.setPosition(this.sprite.x, this.sprite.y); this.front.setPosition(this.sprite.x, this.sprite.y);
    this.rear.setScale(this.sprite.scaleX, this.sprite.scaleY); this.front.setScale(this.sprite.scaleX, this.sprite.scaleY);
    const job = this.running;
    if (job) {
      job.ms += delta;
      if (job.cue.card === "Encore for the Captain" && !job.costShown && job.ms >= 200) { job.costShown = true; this.onCost(job.cue); }
      if (job.cue.hpCost !== undefined && job.cue.card !== "Encore for the Captain" && job.ms < 160) this.hpFlash(job.ms);
      const delay = job.cue.hpCost !== undefined && job.cue.card !== "Encore for the Captain" ? 160 : 0;
      const p = Phaser.Math.Clamp((job.ms - delay) / (job.duration - delay), 0, 1);
      if (job.ms >= delay) this.paint(job.cue, p);
      if (!job.peak && p >= .55) {
        job.peak = true; this.onPeak(job.cue); this.history.push(`peak:${job.cue.card}`);
        if (job.cue.card === "Immovable") this.immovable = true;
        if (job.cue.card === "Amp's Feedback") this.amp = true;
        if (["Unbroken Focus", "Above Time", "Four Sword Style - Blood Feud"].includes(job.cue.card)) this.powers.add(job.cue.card);
      }
      if (job.ms >= job.duration) {
        this.running = null; this.history.push(`complete:${job.cue.card}`); job.cue.complete?.();
      }
    }
    if (this.immovable || this.expiry < 350) {
      this.ring(this.back, 96, 183, 54, 9, "#59411d", 3, this.immovable ? 1 : 3 + Math.floor(this.expiry / 70));
      this.ring(this.back, 96, 183, 54, 9, "#ffe19a", 2, this.immovable ? 2 : 3 + Math.floor(this.expiry / 70));
    }
    if (this.fracture < 400) {
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; this.dot(this.fore, 96 + Math.cos(a) * (35 + this.fracture / 12), 183 + Math.sin(a) * (8 + this.fracture / 30) - this.fracture / 18, "#ffe69a", 3, 2); }
      this.star(130, 135, Math.max(1, 15 - this.fracture / 25), "#fff9d6");
    }
    this.status(); this.snap(this.back, this.rear); this.snap(this.fore, this.front);
  }
  private dot(c: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = w): void { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }
  private ring(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, color: string, width = 2, skip = 1, phase = 0): void {
    for (let i = 0; i < 160; i += skip) { const a = i * Math.PI / 80 + phase; this.dot(c, x + Math.cos(a) * rx, y + Math.sin(a) * ry, color, width); }
  }
  private star(x: number, y: number, r: number, color: string): void { this.dot(this.fore, x - r, y, color, r * 2 + 1, 2); this.dot(this.fore, x, y - r, color, 2, r * 2 + 1); }
  private hpFlash(t: number): void {
    // Copy only the current alpha silhouette to a separate overlay: sprite tint,
    // texture, frame, scale, origin and animation state are never changed.
    const f = this.sprite.frame, c = this.fore;
    c.save(); c.drawImage(f.source.image as CanvasImageSource, f.cutX, f.cutY, f.cutWidth, f.cutHeight, Math.round(96 - this.sprite.originX * f.cutWidth), Math.round(192 - this.sprite.originY * f.cutHeight), f.cutWidth, f.cutHeight);
    c.globalCompositeOperation = "source-in"; c.fillStyle = Math.floor(t / 45) % 2 ? "#fcb0a0" : "#e3334d"; c.fillRect(0, 0, 192, 192); c.restore();
  }
  private paint(cue: Cue, p: number): void {
    const gold = cue.stance === "FistBlade" ? "#ed62ba" : "#ffe19a";
    const b = this.back, f = this.fore, end = Math.min(1, (1 - p) * 5), phase = p * Math.PI * 2;
    switch (cue.card) {
      case "Whirlwind Focus":
        // No procedural effect while canon-based stance transitions await approval.
        break;
      case "Embrace the Chaos": break; // Existing approved 850 ms entry is played by the host after the HP flash.
      case "Immovable":
        this.ring(b, 96, 187 - Math.max(0, 1 - p * 4) * 80, 40, 8, "#ffe19a", p < .25 ? 4 : 2);
        if (p > .22) for (let i = 0; i < 14; i++) this.dot(b, 96 + (i % 2 ? 1 : -1) * (15 + p * 47 + i % 5), 186 - Math.sin(p * Math.PI) * (3 + i % 4), "#b79c68", 2); break;
      case "Harmony's Lecture":
        for (let i = 0; i < 40; i++) { const y = 185 - ((p * 140 + i * 11) % 135); this.dot(b, 67 + i * 17 % 58, y, i % 3 ? "#a8e9b8" : "#f1ffdf", i % 3 ? 2 : 3); }
        if (cue.debuffs) for (let i = 0; i < 12; i++) this.dot(f, 68 + i * 17 % 56, 90 + i * 7 + p * 38, "#50485c", p < .8 ? 2 : 1); break;
      case "Harmony's Refrain": // red drops stream in from the enemies and turn into green healing
        for (let i = 0; i < 26; i++) { const q = (p * 1.6 + i / 26) % 1, y = 118 + (i * 29) % 58; if (q < .7) this.dot(f, 190 - q * 134, y + Math.sin(q * 6 + i) * 4, i % 3 ? "#d8283c" : "#ff8a86", 4, 2); }
        for (let i = 0; i < 24; i++) { const y = 185 - ((p * 140 + i * 11) % 135); if (p > .3) this.dot(b, 67 + i * 17 % 58, y, i % 3 ? "#a8e9b8" : "#f1ffdf", i % 3 ? 2 : 3); }
        break;
      case "Second Breath": {
        this.ring(f, 114 + p * 14, 86 - p * 8, 2 + p * 7, 2 + p * 3, "#fff9dc", 1, 3);
        if (p < .45) this.star(119 + p * 35, 86 - p * 78, 3, gold); break;
      }
      case "Moment of Clarity": case "Clarity's Turn": {
        const n = cue.card === "Moment of Clarity" ? 22 : 11;
        for (let i = 0; i < n; i++) { const a = i * 2.4, r = (1 - p) * (24 + i % 4 * 8); this.dot(f, 106 + Math.cos(a) * r, 78 + Math.sin(a) * r, i % 3 ? gold : "#ffffff", 2); }
        this.star(106, 78, Math.sin(p * Math.PI) * 5, "#fff6dc"); break;
      }
      case "Encore for the Captain":
        for (let y = 20; y < 187; y++) for (let x = 35; x < 158; x++) if (Math.abs(x - 96) < (y - 18) * .34 && (x + y) % 4 === 0) this.dot(b, x, y, "#f9e8a3");
        if (p >= .2 && p < .36) this.hpFlash((p - .2) * 1000);
        for (let i = 0; i < 14; i++) this.dot(b, 152 - p * 55 + i % 5, 10 + p * 140 + i * 2, "#ffe19a", 2); break;
      case "Amp's Feedback":
        for (let i = 0; i < 3; i++) { const q = (p * 1.8 - i * .3); if (q > 0 && q < 1) this.ring(b, 96, 120, q * 78, q * 69, i % 2 ? "#fff5d6" : "#edbe59", 2, q > .8 ? 3 : 1); }
        for (let i = 0; i < 8; i++) this.dot(b, 154 - p * 55, 8 + i * 4 + p * 90, "#ffe19a", 2); break;
      case "Unbroken Focus":
        for (let layer = 0; layer < 3; layer++) for (let x = 67 + layer * 9; x < 125 - layer * 9; x++) for (let y = 187 - Math.min(1, p * 3) * 163; y < 187; y++) if ((x + y) % (layer ? 3 : 5) === 0 && end > (x % 5) / 5) this.dot(b, x, y, ["#72a5d1", "#bbdeef", "#f0ffff"][layer]); break;
      case "Above Time":
        this.ring(b, 96, 119, 63, 63, "#eccb6f", 2, end < .8 ? 3 : 1);
        for (let i = 0; i < 12; i++) { const a = phase + i * Math.PI / 6; for (let r = 55; r < 62; r++) this.dot(b, 96 + Math.sin(a) * r, 119 - Math.cos(a) * r, "#fff1b4", 2); }
        for (let r = 0; r < 42; r++) this.dot(b, 96 + Math.sin(phase) * r, 119 - Math.cos(phase) * r, "#fff1b4", 2); break;
      case "Four Sword Style - Blood Feud":
        this.ring(b, 96, 130, p * 82, p * 58, "#dc3d59", 3, end < .8 ? 3 : 1);
        // Crimson glints around weapon locations, never repaints source pixels.
        [[63, 99], [132, 118], [75, 146], [119, 82]].forEach(([x,y], i) => this.star(x, y, (3 + Math.sin(phase + i) * 3) * end, "#ff5269")); break;
    }
  }
  private status(): void {
    const icons = [...this.powers]; if (this.amp || this.ampFlash < 300) icons.unshift("Amp's Feedback");
    icons.forEach((name, i) => {
      const x = 65 + i * 15, y = 30, c = this.fore;
      this.dot(c, x, y, "#17283b", 12, 12);
      const color = name === "Unbroken Focus" ? "#bfefff" : name.includes("Blood Feud") ? "#ff5269" : "#ffe19a";
      if (name === "Amp's Feedback") { this.dot(c, x + 2, y + 2, this.ampFlash < 300 ? "#ffffff" : color, 8, 8); this.dot(c, x + 5, y + 4, "#25314a", 3, 4); }
      else if (name === "Above Time") { this.ring(c, x + 6, y + 6, 4, 4, color, 1); this.dot(c, x + 6, y + 3, color, 1, 4); }
      else if (name === "Unbroken Focus") { this.dot(c, x + 5, y + 2, color, 2, 8); this.dot(c, x + 2, y + 5, color, 8, 2); }
      else { this.dot(c, x + 3, y + 2, color, 2, 8); this.dot(c, x + 7, y + 2, color, 2, 8); }
    });
  }
  private snap(c: CanvasRenderingContext2D, image: Phaser.GameObjects.Image): void {
    const data = c.getImageData(0, 0, 192, 192);
    for (let i = 3; i < data.data.length; i += 4) data.data[i] = data.data[i] >= 128 ? 255 : 0;
    c.putImageData(data, 0, 0); (image.texture as Phaser.Textures.CanvasTexture).refresh();
  }
}
