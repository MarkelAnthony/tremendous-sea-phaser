import Phaser from "phaser";

export type RileyStance = "FourSword" | "FistBlade" | "Entropy";
/** Separate, native-grid VFX. Never writes to the character or its animation. */
export class RileyBlockAura {
  readonly image: Phaser.GameObjects.Image;
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private elapsed: number = 701;
  private applied: boolean = true;
  private apply: () => void = () => {};
  stance: RileyStance = "FourSword";
  readonly duration: number = 700;
  constructor(scene: Phaser.Scene, key: string, x: number, feetY: number) {
    const texture = scene.textures.createCanvas(key, 160, 160)!;
    this.canvas = texture.getSourceImage() as HTMLCanvasElement;
    this.context = this.canvas.getContext("2d")!;
    texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.image = scene.add.image(x, feetY, key).setOrigin(.5, 1).setScale(1.35).setVisible(false);
  }
  start(stance: RileyStance, apply: () => void): void {
    this.stance = stance; this.apply = apply; this.elapsed = 0; this.applied = false;
  }
  get state(): { ms: number; active: boolean; applied: boolean } {
    return { ms: Math.round(this.elapsed), active: this.elapsed < 700, applied: this.applied };
  }
  update(delta: number): void {
    this.elapsed = Math.min(701, this.elapsed + delta);
    if (this.elapsed >= 200 && !this.applied) { this.applied = true; this.apply(); }
    const c = this.context, t = this.elapsed;
    c.clearRect(0, 0, 160, 160);
    this.image.setVisible(t < 700);
    if (t < 100) {
      c.fillStyle = "#fff6d7";
      for (let i = 0; i < 12; i++) {
        const a = Math.PI + i * Math.PI / 11, r = 12 + t * .18;
        for (let n = 0; n < 9; n++) c.fillRect(Math.round(80 + Math.cos(a) * (r+n)), Math.round(155 + Math.sin(a) * (r+n)*.45), 1, 1);
      }
    } else if (t < 700) {
      const grow = t < 250 ? Math.min(1,(t-100)/100) : t > 550 ? (700-t)/150 : 1;
      const flicker = Math.floor(t / 65) % 3;
      const colors = this.stance === "FistBlade" ? ["#73244f", "#cf3c84", "#fa80bc", "#fff5e9"] : ["#8c5b20", "#dfaa35", "#ffe18b", "#fff9e4"];
      const spikes = [0,65,20,102,40,116,53,126,56,116,40,102,20,65,0];
      for (let layer = 0; layer < 4; layer++) {
        c.fillStyle = colors[layer]; c.beginPath(); c.moveTo(25+layer*9,158);
        spikes.forEach((h,i) => {
          const x = 25 + i*8 + (80-(25+i*8))*layer*.12;
          const height = (h - layer*13 + (i%2 ? flicker*3 : 0))*grow;
          c.lineTo(Math.round(x),Math.round(158-Math.max(0,height)));
        });
        c.lineTo(135-layer*9,158); c.closePath(); c.fill();
      }
      const tips = this.stance === "FourSword" ? ["#5acb70","#ed5682","#f3ca55","#599dd9"] : [colors[2]];
      for (let i=0;i<8;i++) {
        c.fillStyle=tips[i%tips.length];
        c.fillRect(Math.round(33+i*13+(i%2?flicker:-flicker)),Math.round(153-(26+(i*23)%98)*grow),2,3);
      }
    }
    // Snap polygon coverage to the native grid: no antialiased edge pixels.
    const pixels = c.getImageData(0, 0, 160, 160);
    for (let i=3; i<pixels.data.length; i+=4) pixels.data[i] = pixels.data[i] >= 128 ? 255 : 0;
    c.putImageData(pixels, 0, 0);
    (this.image.texture as Phaser.Textures.CanvasTexture).refresh();
  }
}
