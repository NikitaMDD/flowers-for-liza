import * as THREE from 'three';

function coverTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 540;
    const ctx = canvas.getContext('2d')!;
    const paper = ctx.createLinearGradient(0, 0, 220, 540);
    paper.addColorStop(0, '#fff6ef');
    paper.addColorStop(1, '#f6cdd1');
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 900, 540);
    ctx.strokeStyle = '#cb8d81';
    ctx.lineWidth = 5;
    ctx.strokeRect(26, 26, 848, 488);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#571931';
    ctx.font = 'bold italic 153px Georgia, serif';
    ctx.fillText('Для Лизы', 450, 295, 790);
    ctx.font = '110px serif';
    ctx.fillText('♡', 450, 438);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

export class GiftCard extends THREE.Group {
    private readonly texture = coverTexture();
    private readonly front = new THREE.MeshBasicMaterial({ map: this.texture, color: 0xc499a1 });
    private readonly paper = new THREE.MeshBasicMaterial({ color: '#eab9c1' });
    private readonly gold = new THREE.MeshBasicMaterial({ color: '#efb575' });
    public readonly body = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.99, 0.025),
        [this.paper, this.paper, this.paper, this.paper, this.front, this.paper],
    );
    private readonly eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.013, 8, 24), this.gold);
    private readonly cord: THREE.Mesh;

    constructor() {
        super();
        this.body.position.set(0.23, -1.05, 1.86);
        this.body.rotation.set(-0.31, 0, -0.16);
        this.eyelet.position.set(0, 0.39, 0.018);
        this.body.add(this.eyelet);
        const hole = this.body.localToWorld(this.eyelet.position.clone());
        const loop = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-0.08, -0.12, 1.27),
            new THREE.Vector3(0, -0.44, 1.57),
            hole.clone().add(new THREE.Vector3(-0.018, 0, 0.02)),
            hole.clone().add(new THREE.Vector3(0.018, 0, -0.045)),
            new THREE.Vector3(0.19, -0.4, 1.45),
            new THREE.Vector3(0.1, -0.15, 1.24),
        ]);
        this.cord = new THREE.Mesh(new THREE.TubeGeometry(loop, 48, 0.012, 8), this.gold);
        this.add(this.cord, this.body);
    }

    public dispose(): void {
        this.body.geometry.dispose();
        this.eyelet.geometry.dispose();
        this.cord.geometry.dispose();
        this.texture.dispose();
        this.front.dispose();
        this.paper.dispose();
        this.gold.dispose();
    }
}
