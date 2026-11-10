import { useEffect, useRef } from 'react';

export default function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let time = 0;

    interface IParticle {
      x: number; y: number; vx: number; vy: number;
      radius: number; color: string; alpha: number;
      update(): void; draw(): void;
    }

    let particles: IParticle[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    const COLORS = ['#0ea5e9','#d946ef','#6366f1','#22d3ee','#a78bfa'];

    class Particle implements IParticle {
      x: number; y: number; vx: number; vy: number;
      radius: number; color: string; alpha: number;
      constructor() {
        this.x = Math.random() * canvas!.width;
        this.y = Math.random() * canvas!.height;
        this.vx = (Math.random() - 0.5) * 0.4;
        this.vy = (Math.random() - 0.5) * 0.4;
        this.radius = Math.random() * 1.8 + 0.5;
        this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
        this.alpha = Math.random() * 0.6 + 0.1;
      }
      update() {
        this.x += this.vx; this.y += this.vy;
        if (this.x < 0 || this.x > canvas!.width)  this.vx *= -1;
        if (this.y < 0 || this.y > canvas!.height) this.vy *= -1;
      }
      draw() {
        ctx!.save();
        ctx!.globalAlpha = this.alpha;
        ctx!.fillStyle = this.color;
        ctx!.shadowBlur = 8;
        ctx!.shadowColor = this.color;
        ctx!.beginPath();
        ctx!.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx!.fill();
        ctx!.restore();
      }
    }

    const init = () => {
      resize();
      particles = Array.from({ length: 100 }, () => new Particle());
    };

    const drawConnections = () => {
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 110) {
            ctx!.save();
            ctx!.globalAlpha = (1 - dist / 110) * 0.12;
            ctx!.strokeStyle = '#0ea5e9';
            ctx!.lineWidth = 0.5;
            ctx!.beginPath();
            ctx!.moveTo(particles[i].x, particles[i].y);
            ctx!.lineTo(particles[j].x, particles[j].y);
            ctx!.stroke();
            ctx!.restore();
          }
        }
      }
    };

    const drawBg = () => {
      const g = ctx!.createRadialGradient(
        canvas.width * (0.3 + 0.2 * Math.sin(time * 0.001)),
        canvas.height * (0.3 + 0.2 * Math.cos(time * 0.0007)),
        0, canvas.width / 2, canvas.height / 2,
        Math.max(canvas.width, canvas.height)
      );
      g.addColorStop(0, 'rgba(14,165,233,0.08)');
      g.addColorStop(0.4, 'rgba(99,102,241,0.04)');
      g.addColorStop(0.8, 'rgba(217,70,239,0.06)');
      g.addColorStop(1, 'rgba(10,10,15,0)');
      ctx!.fillStyle = g;
      ctx!.fillRect(0, 0, canvas.width, canvas.height);
    };

    const animate = () => {
      time++;
      ctx!.clearRect(0, 0, canvas.width, canvas.height);
      ctx!.fillStyle = '#0a0a0f';
      ctx!.fillRect(0, 0, canvas.width, canvas.height);
      drawBg();
      particles.forEach(p => { p.update(); p.draw(); });
      drawConnections();
      animId = requestAnimationFrame(animate);
    };

    init();
    animate();
    window.addEventListener('resize', init);
    return () => { cancelAnimationFrame(animId); window.removeEventListener('resize', init); };
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 z-0" style={{ pointerEvents: 'none' }} />;
}
