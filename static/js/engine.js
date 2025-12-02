/**
 * 剑来·修仙录 - 游戏引擎 (增强版)
 * Canvas 2D 渲染引擎
 */

class GameEngine {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.entities = [];
        this.particles = [];
        this.projectiles = [];
        this.running = false;
        this.lastTime = 0;
        this.deltaTime = 0;
        
        // 背景星星
        this.stars = [];
        for (let i = 0; i < 80; i++) {
            this.stars.push({
                x: Math.random() * 2000,
                y: Math.random() * 1000,
                size: Math.random() * 2 + 0.5,
                twinkle: Math.random() * Math.PI * 2
            });
        }
        
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }
    
    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        this.bounds = {
            left: 30,
            right: this.width - 30,
            top: 120,
            bottom: this.height - 200
        };
    }
    
    start() {
        this.running = true;
        this.lastTime = performance.now();
        this.gameLoop();
    }
    
    stop() {
        this.running = false;
    }
    
    gameLoop() {
        if (!this.running) return;
        
        const currentTime = performance.now();
        this.deltaTime = Math.min(0.1, (currentTime - this.lastTime) / 1000);
        this.lastTime = currentTime;
        
        this.update();
        this.render();
        
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        this.entities.forEach(entity => {
            if (entity.update) entity.update(this.deltaTime);
        });
        
        this.projectiles = this.projectiles.filter(p => {
            p.update(this.deltaTime);
            return p.active && p.x > -50 && p.x < this.width + 50 && p.y > -50 && p.y < this.height + 50;
        });
        
        this.particles = this.particles.filter(p => {
            p.update(this.deltaTime);
            return p.life > 0;
        });
    }
    
    render() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.drawBackground();
        this.drawGround();
        
        // 按Y坐标排序绘制实体
        const sortedEntities = [...this.entities].sort((a, b) => a.y - b.y);
        sortedEntities.forEach(entity => {
            if (entity.render) entity.render(this.ctx);
        });
        
        this.projectiles.forEach(p => p.render(this.ctx));
        this.particles.forEach(p => p.render(this.ctx));
        
        // 绘制冲击波
        this.renderShockwaves();
    }
    
    renderShockwaves() {
        if (!this.shockwaves) return;
        
        this.shockwaves = this.shockwaves.filter(sw => {
            sw.radius += (sw.maxRadius - sw.radius) * 0.15;
            sw.alpha *= 0.92;
            sw.lineWidth *= 0.95;
            
            if (sw.alpha < 0.02) return false;
            
            this.ctx.save();
            this.ctx.strokeStyle = sw.color;
            this.ctx.globalAlpha = sw.alpha;
            this.ctx.lineWidth = sw.lineWidth;
            this.ctx.shadowColor = sw.color;
            this.ctx.shadowBlur = 15;
            
            this.ctx.beginPath();
            this.ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            this.ctx.stroke();
            
            this.ctx.restore();
            return true;
        });
    }
    
    drawBackground() {
        // 夜空渐变
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        gradient.addColorStop(0, '#050510');
        gradient.addColorStop(0.3, '#0a0a20');
        gradient.addColorStop(0.6, '#151530');
        gradient.addColorStop(1, '#1a1a35');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // 闪烁的星星
        const time = Date.now() / 1000;
        this.stars.forEach(star => {
            const alpha = 0.3 + Math.sin(time * 2 + star.twinkle) * 0.3;
            this.ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            this.ctx.beginPath();
            this.ctx.arc(star.x % this.width, star.y % (this.height * 0.6), star.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        // 远山剪影
        this.ctx.fillStyle = 'rgba(20, 20, 40, 0.8)';
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.bounds.bottom);
        for (let x = 0; x <= this.width; x += 50) {
            const y = this.bounds.bottom - 50 - Math.sin(x * 0.01) * 30 - Math.sin(x * 0.02) * 20;
            this.ctx.lineTo(x, y);
        }
        this.ctx.lineTo(this.width, this.bounds.bottom);
        this.ctx.closePath();
        this.ctx.fill();
    }
    
    drawGround() {
        const groundY = this.bounds.bottom;
        
        // 地面渐变
        const gradient = this.ctx.createLinearGradient(0, groundY, 0, this.height);
        gradient.addColorStop(0, '#2a2a45');
        gradient.addColorStop(0.3, '#222238');
        gradient.addColorStop(1, '#1a1a30');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, groundY, this.width, this.height - groundY);
        
        // 地面纹理线
        this.ctx.strokeStyle = 'rgba(100, 100, 150, 0.2)';
        this.ctx.lineWidth = 1;
        for (let y = groundY + 20; y < this.height; y += 30) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.width, y);
            this.ctx.stroke();
        }
        
        // 地面分界线
        this.ctx.strokeStyle = 'rgba(100, 150, 255, 0.3)';
        this.ctx.lineWidth = 2;
        this.ctx.shadowColor = 'rgba(100, 150, 255, 0.5)';
        this.ctx.shadowBlur = 10;
        this.ctx.beginPath();
        this.ctx.moveTo(0, groundY);
        this.ctx.lineTo(this.width, groundY);
        this.ctx.stroke();
        this.ctx.shadowBlur = 0;
    }
    
    addEntity(entity) {
        this.entities.push(entity);
    }
    
    removeEntity(entity) {
        const index = this.entities.indexOf(entity);
        if (index > -1) this.entities.splice(index, 1);
    }
    
    addProjectile(projectile) {
        this.projectiles.push(projectile);
    }
    
    addParticle(particle) {
        this.particles.push(particle);
    }
    
    createParticleBurst(x, y, color, count = 20, options = {}) {
        const intensity = options.intensity || 1;
        const hasTrail = options.trail || false;
        const hasGlow = options.glow || true;
        
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 / count) * i + Math.random() * 0.5;
            const speed = (80 + Math.random() * 150) * intensity;
            this.addParticle(new Particle(x, y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: color,
                size: (2 + Math.random() * 4) * intensity,
                life: 0.4 + Math.random() * 0.4,
                glow: hasGlow,
                trail: hasTrail
            }));
        }
        
        // 添加核心闪光
        if (count > 15) {
            this.addParticle(new Particle(x, y, {
                vx: 0, vy: 0,
                color: '#ffffff',
                size: 15 * intensity,
                life: 0.2,
                glow: true
            }));
        }
    }
    
    // 创建炫酷打击特效
    createHitBurst(x, y, color, quality = 'common', level = 1) {
        const qualityMult = { 'common': 1, 'uncommon': 1.3, 'rare': 1.6, 'epic': 2, 'legendary': 2.5, 'mythic': 3.5 };
        const mult = qualityMult[quality] || 1;
        const count = Math.floor(25 * mult);
        
        // 主要爆发粒子
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 / count) * i + Math.random() * 0.3;
            const speed = (100 + Math.random() * 200) * mult;
            this.addParticle(new Particle(x, y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: i % 3 === 0 ? '#ffffff' : color,
                size: (3 + Math.random() * 5) * mult,
                life: 0.3 + Math.random() * 0.4,
                glow: true,
                trail: quality !== 'common'
            }));
        }
        
        // 冲击波
        this.addShockwave(x, y, color, 80 * mult);
        
        // 高品质额外效果
        if (quality === 'epic' || quality === 'legendary' || quality === 'mythic') {
            // 星芒效果
            for (let i = 0; i < 6; i++) {
                const angle = (Math.PI / 3) * i;
                for (let j = 0; j < 5; j++) {
                    const dist = 20 + j * 15;
                    setTimeout(() => {
                        this.addParticle(new Particle(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist, {
                            vx: Math.cos(angle) * 50,
                            vy: Math.sin(angle) * 50,
                            color: '#ffffff',
                            size: 4 - j * 0.5,
                            life: 0.2,
                            glow: true
                        }));
                    }, j * 20);
                }
            }
        }
        
        // 传说/神话额外环
        if (quality === 'legendary' || quality === 'mythic') {
            setTimeout(() => this.addShockwave(x, y, '#ffffff', 100), 80);
            setTimeout(() => this.addShockwave(x, y, color, 120), 160);
        }
        
        // 神话品质极光效果
        if (quality === 'mythic') {
            for (let i = 0; i < 20; i++) {
                setTimeout(() => {
                    const angle = Math.random() * Math.PI * 2;
                    const dist = 30 + Math.random() * 50;
                    this.addParticle(new Particle(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist, {
                        vx: (Math.random() - 0.5) * 100,
                        vy: -150 - Math.random() * 100,
                        color: ['#ff3366', '#ffaa00', '#00ffaa', '#aa66ff'][i % 4],
                        size: 5 + Math.random() * 4,
                        life: 0.5 + Math.random() * 0.3,
                        glow: true,
                        trail: true
                    }));
                }, i * 15);
            }
        }
    }
    
    createSkillEffect(x, y, color, type = 'burst', options = {}) {
        const intensity = options.intensity || 1;
        const skillLevel = options.level || 1;
        const particleCount = Math.floor(30 * intensity * (1 + skillLevel * 0.2));
        
        if (type === 'burst') {
            // 爆发特效 - 用于AOE技能
            for (let i = 0; i < particleCount; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = (50 + Math.random() * 200) * intensity;
                this.addParticle(new Particle(x, y, {
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    color: color,
                    size: (3 + Math.random() * 5) * intensity,
                    life: 0.5 + Math.random() * 0.5,
                    glow: true
                }));
            }
            // 中心冲击波
            this.addShockwave(x, y, color, 150 * intensity);
        } else if (type === 'slash') {
            // 剑气斩击特效
            for (let i = 0; i < particleCount; i++) {
                const offsetX = (Math.random() - 0.5) * 120 * intensity;
                const offsetY = (Math.random() - 0.5) * 50;
                this.addParticle(new Particle(x + offsetX, y + offsetY, {
                    vx: (200 + Math.random() * 150) * intensity,
                    vy: (Math.random() - 0.5) * 60,
                    color: color,
                    size: (2 + Math.random() * 4) * intensity,
                    life: 0.3 + Math.random() * 0.3,
                    trail: true
                }));
            }
        } else if (type === 'sword_qi') {
            // 剑气波动
            this.createSwordQi(x, y, color, options.facing || 1, skillLevel);
        } else if (type === 'thunder') {
            // 雷电特效
            this.createThunderEffect(x, y, color, skillLevel);
        } else if (type === 'fire') {
            // 火焰特效
            this.createFireEffect(x, y, color, skillLevel);
        } else if (type === 'ice') {
            // 冰霜特效
            this.createIceEffect(x, y, color, skillLevel);
        } else if (type === 'heal') {
            // 治疗特效
            this.createHealEffect(x, y, skillLevel);
        } else if (type === 'spirit') {
            // 灵力爆发
            this.createSpiritBurst(x, y, color, skillLevel);
        }

        // 附加增强特效
        if (options.runeCircle) {
            this.createRuneCircle(x, y, color, skillLevel, intensity);
        }
        if (options.energyAura) {
            this.createEnergyAura(x, y, color, intensity);
        }
        if (options.swordOrbit) {
            this.createSwordOrbit(x, y, color, skillLevel);
        }
        if (options.meteorRain && options.targetX !== undefined && options.targetY !== undefined) {
            this.createMeteorRain(options.targetX, options.targetY, color, skillLevel, options.meteorRain);
        }
    }
    
    // 冲击波效果
    addShockwave(x, y, color, radius) {
        this.shockwaves = this.shockwaves || [];
        this.shockwaves.push({
            x, y, color,
            radius: 10,
            maxRadius: radius,
            alpha: 0.8,
            lineWidth: 4
        });
    }
    
    // 剑气特效
    createSwordQi(x, y, color, facing, level) {
        const count = 15 + level * 5;
        for (let i = 0; i < count; i++) {
            const angle = (Math.random() - 0.5) * 0.6;
            const speed = 350 + Math.random() * 200 + level * 50;
            this.addParticle(new Particle(x, y + (Math.random() - 0.5) * 30, {
                vx: Math.cos(angle) * speed * facing,
                vy: Math.sin(angle) * speed,
                color: color,
                size: 3 + Math.random() * 4 + level,
                life: 0.4 + Math.random() * 0.3,
                trail: true,
                glow: true
            }));
        }
        // 剑光尾迹
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                this.addParticle(new Particle(x + facing * i * 30, y, {
                    vx: facing * 100,
                    vy: 0,
                    color: '#ffffff',
                    size: 8 - i,
                    life: 0.2,
                    glow: true
                }));
            }, i * 30);
        }
    }
    
    // 雷电特效
    createThunderEffect(x, y, color, level) {
        // 闪电分支
        const branches = 3 + level;
        for (let b = 0; b < branches; b++) {
            let bx = x, by = y - 100;
            const targetX = x + (Math.random() - 0.5) * 80;
            const targetY = y + 20;
            const segments = 6 + Math.floor(Math.random() * 4);
            
            for (let i = 0; i < segments; i++) {
                const nx = bx + (targetX - bx) / (segments - i) + (Math.random() - 0.5) * 40;
                const ny = by + (targetY - by) / (segments - i);
                
                this.addParticle(new Particle(bx, by, {
                    vx: (nx - bx) * 3,
                    vy: (ny - by) * 3,
                    color: color,
                    size: 4 + level,
                    life: 0.15,
                    trail: true,
                    glow: true
                }));
                bx = nx;
                by = ny;
            }
        }
        // 落点火花
        this.createParticleBurst(x, y, color, 20 + level * 5);
        this.addShockwave(x, y, color, 80 + level * 20);
    }
    
    // 火焰特效
    createFireEffect(x, y, color, level) {
        const count = 25 + level * 8;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * 50 * (1 + level * 0.3);
            this.addParticle(new Particle(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist, {
                vx: (Math.random() - 0.5) * 100,
                vy: -80 - Math.random() * 150,
                color: i % 3 === 0 ? '#ff4400' : (i % 3 === 1 ? '#ff8800' : '#ffcc00'),
                size: 4 + Math.random() * 6 + level,
                life: 0.5 + Math.random() * 0.5,
                gravity: -100,
                glow: true
            }));
        }
        // 烟雾
        for (let i = 0; i < 8; i++) {
            this.addParticle(new Particle(x + (Math.random() - 0.5) * 40, y, {
                vx: (Math.random() - 0.5) * 30,
                vy: -30 - Math.random() * 50,
                color: '#333333',
                size: 15 + Math.random() * 15,
                life: 0.8 + Math.random() * 0.4,
                gravity: -20
            }));
        }
    }
    
    // 冰霜特效
    createIceEffect(x, y, color, level) {
        // 冰晶
        const count = 20 + level * 5;
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 / count) * i;
            const speed = 100 + Math.random() * 150;
            this.addParticle(new Particle(x, y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: i % 2 === 0 ? '#88ddff' : '#ffffff',
                size: 3 + Math.random() * 4 + level * 0.5,
                life: 0.6 + Math.random() * 0.4,
                glow: true
            }));
        }
        // 冰雾
        for (let i = 0; i < 15; i++) {
            this.addParticle(new Particle(x + (Math.random() - 0.5) * 80, y + (Math.random() - 0.5) * 40, {
                vx: (Math.random() - 0.5) * 50,
                vy: (Math.random() - 0.5) * 30,
                color: 'rgba(200, 230, 255, 0.5)',
                size: 20 + Math.random() * 20,
                life: 0.8 + Math.random() * 0.5
            }));
        }
    }

    // 法阵/符文
    createRuneCircle(x, y, color, level = 1, intensity = 1) {
        const rings = 1 + Math.floor(level / 2);
        for (let r = 0; r < rings; r++) {
            const radius = 45 * intensity + r * 18;
            const segments = 24 + level * 4;
            for (let i = 0; i < segments; i++) {
                const angle = (Math.PI * 2 / segments) * i;
                const px = x + Math.cos(angle) * radius;
                const py = y + Math.sin(angle) * radius;
                this.addParticle(new Particle(px, py, {
                    vx: -Math.sin(angle) * (40 + r * 10),
                    vy: Math.cos(angle) * (40 + r * 10),
                    color: i % 3 === 0 ? '#ffffff' : color,
                    size: 3 + r,
                    life: 0.5 + 0.15 * level,
                    glow: true,
                    trail: true
                }));
            }
        }
        // 中心符文
        this.addParticle(new Particle(x, y, {
            vx: 0,
            vy: 0,
            color: '#ffffff',
            size: 18 + level * 2,
            life: 0.4,
            glow: true
        }));
    }

    // 灵力光柱/气场
    createEnergyAura(x, y, color, intensity = 1) {
        const strands = 10 + Math.floor(intensity * 6);
        for (let i = 0; i < strands; i++) {
            const angle = Math.random() * Math.PI * 2;
            const radius = 20 + Math.random() * 40;
            this.addParticle(new Particle(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, {
                vx: (Math.random() - 0.5) * 40,
                vy: -50 - Math.random() * 80,
                color: i % 2 === 0 ? this.hexToRgba(color, 0.8) : 'rgba(255,255,255,0.8)',
                size: 4 + Math.random() * 6,
                life: 0.6 + Math.random() * 0.4,
                glow: true
            }));
        }
        // 竖直能量线
        for (let i = 0; i < 3; i++) {
            const offset = (i - 1) * 12;
            this.addParticle(new Particle(x + offset, y - 40, {
                vx: 0,
                vy: -120,
                color: this.hexToRgba(color, 0.6),
                size: 6,
                life: 0.5,
                trail: true,
                glow: true
            }));
        }
    }

    // 剑阵旋绕
    createSwordOrbit(x, y, color, level = 1) {
        const swords = 4 + level * 2;
        const radius = 35 + level * 5;
        for (let i = 0; i < swords; i++) {
            const angle = (Math.PI * 2 / swords) * i;
            const px = x + Math.cos(angle) * radius;
            const py = y + Math.sin(angle) * radius;
            this.addParticle(new Particle(px, py, {
                vx: -Math.sin(angle) * 140,
                vy: Math.cos(angle) * 140,
                color: i % 2 === 0 ? color : '#ffffff',
                size: 5,
                life: 0.45 + level * 0.05,
                glow: true,
                trail: true
            }));
        }
    }

    // 陨星火雨
    createMeteorRain(x, y, color, level = 1, quality = 'common') {
        const baseCount = 4 + level * 2;
        const extra = quality === 'mythic' ? 4 : quality === 'legendary' ? 2 : quality === 'epic' ? 1 : 0;
        const count = baseCount + extra;
        for (let i = 0; i < count; i++) {
            const startX = x + (Math.random() - 0.5) * 180;
            const startY = y - 280 - Math.random() * 120;
            const vx = (Math.random() - 0.5) * 80;
            const vy = 250 + Math.random() * 200;
            this.addParticle(new Particle(startX, startY, {
                vx,
                vy,
                color,
                size: 6 + Math.random() * 4,
                life: 0.8,
                glow: true,
                trail: true
            }));
        }
    }

    hexToRgba(color, alpha = 1) {
        if (!color) return `rgba(255, 255, 255, ${alpha})`;
        if (color.startsWith('rgba')) return color;
        if (color.startsWith('rgb')) {
            return color.replace('rgb', 'rgba').replace(')', `, ${alpha})`);
        }
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(color);
        if (result) {
            const r = parseInt(result[1], 16);
            const g = parseInt(result[2], 16);
            const b = parseInt(result[3], 16);
            return `rgba(${r}, ${g}, ${b}, ${alpha})`;
        }
        return `rgba(255, 255, 255, ${alpha})`;
    }
    
    // 治疗特效
    createHealEffect(x, y, level) {
        const count = 20 + level * 5;
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 / count) * i;
            const delay = i * 20;
            setTimeout(() => {
                this.addParticle(new Particle(x + Math.cos(angle) * 50, y + 40, {
                    vx: 0,
                    vy: -100 - Math.random() * 100,
                    color: i % 2 === 0 ? '#00ff88' : '#88ffaa',
                    size: 4 + Math.random() * 3,
                    life: 0.8 + Math.random() * 0.4,
                    glow: true
                }));
            }, delay);
        }
        // 光环
        this.addShockwave(x, y, '#00ff88', 100);
    }
    
    // 灵力爆发
    createSpiritBurst(x, y, color, level) {
        // 灵力环
        const rings = 2 + Math.floor(level / 2);
        for (let r = 0; r < rings; r++) {
            setTimeout(() => {
                this.addShockwave(x, y, color, 120 + r * 40);
            }, r * 100);
        }
        // 灵力粒子
        const count = 40 + level * 10;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 100 + Math.random() * 250;
            this.addParticle(new Particle(x, y, {
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                color: i % 3 === 0 ? color : (i % 3 === 1 ? '#ffffff' : '#aaddff'),
                size: 3 + Math.random() * 5 + level,
                life: 0.6 + Math.random() * 0.5,
                glow: true,
                trail: i % 2 === 0
            }));
        }
    }
}

/**
 * 角色基类
 */
class Character {
    constructor(x, y, options = {}) {
        this.x = x;
        this.y = y;
        this.width = options.width || 50;
        this.height = options.height || 90;
        this.vx = 0;
        this.vy = 0;
        this.speed = options.speed || 180;
        this.color = options.color || '#00aaff';
        this.name = options.name || '角色';
        
        this.maxHp = options.maxHp || 100;
        this.hp = options.hp || this.maxHp;
        this.maxMp = options.maxMp || 50;
        this.mp = options.mp || this.maxMp;
        this.attack = options.attack || 10;
        this.defense = options.defense || 5;
        
        this.facing = 1;
        this.state = 'idle';
        this.stateTime = 0;
        this.invincible = false;
        this.invincibleTime = 0;
        
        this.skillCooldowns = {};
        this.animFrame = 0;
        this.animTime = 0;
        
        // 影子和光效
        this.glowIntensity = 0;
    }
    
    update(deltaTime) {
        this.stateTime += deltaTime;
        this.animTime += deltaTime;
        
        if (this.animTime > 0.12) {
            this.animFrame = (this.animFrame + 1) % 4;
            this.animTime = 0;
        }
        
        if (this.invincible) {
            this.invincibleTime -= deltaTime;
            if (this.invincibleTime <= 0) this.invincible = false;
        }
        
        Object.keys(this.skillCooldowns).forEach(skill => {
            if (this.skillCooldowns[skill] > 0) {
                this.skillCooldowns[skill] -= deltaTime;
            }
        });
        
        if (this.state !== 'hurt' && this.state !== 'dead') {
            this.x += this.vx * deltaTime;
            this.y += this.vy * deltaTime;
        }
        
        if (this.vx > 0) this.facing = 1;
        else if (this.vx < 0) this.facing = -1;
        
        if (this.state === 'hurt' && this.stateTime > 0.25) this.state = 'idle';
        if (this.state === 'attack' && this.stateTime > 0.35) this.state = 'idle';
        
        // 光效衰减
        this.glowIntensity = Math.max(0, this.glowIntensity - deltaTime * 2);
    }
    
    render(ctx) {
        ctx.save();
        
        // 绘制影子
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.ellipse(this.x, this.y + this.height/2 - 5, 25, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.translate(this.x, this.y);
        ctx.scale(this.facing, 1);
        
        // 无敌闪烁
        if (this.invincible && Math.floor(this.invincibleTime * 10) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }
        
        // 攻击光效
        if (this.glowIntensity > 0) {
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 20 * this.glowIntensity;
        }
        
        this.drawBody(ctx);
        
        ctx.restore();
        
        // 名字
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(this.name, this.x, this.y - this.height/2 - 20);
        
        this.drawHealthBar(ctx);
    }
    
    drawBody(ctx) {
        const hw = this.width / 2;
        const hh = this.height / 2;
        
        // 身体
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.roundRect(-hw + 8, -hh + 20, this.width - 16, this.height - 35, 10);
        ctx.fill();
        
        // 头部
        ctx.beginPath();
        ctx.arc(0, -hh + 12, 18, 0, Math.PI * 2);
        ctx.fill();
        
        // 腿部动画
        const legOffset = Math.sin(this.animFrame * Math.PI / 2) * 6;
        ctx.fillRect(-12, hh - 30, 8, 28 + (this.state === 'walk' ? legOffset : 0));
        ctx.fillRect(4, hh - 30, 8, 28 + (this.state === 'walk' ? -legOffset : 0));
        
        // 眼睛
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-6, -hh + 10, 4, 0, Math.PI * 2);
        ctx.arc(6, -hh + 10, 4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(-5, -hh + 10, 2, 0, Math.PI * 2);
        ctx.arc(7, -hh + 10, 2, 0, Math.PI * 2);
        ctx.fill();
    }
    
    drawHealthBar(ctx) {
        const barWidth = 55;
        const barHeight = 7;
        const x = this.x - barWidth / 2;
        const y = this.y - this.height / 2 - 12;
        
        // 背景
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.beginPath();
        ctx.roundRect(x - 1, y - 1, barWidth + 2, barHeight + 2, 4);
        ctx.fill();
        
        // 血量
        const hpPercent = Math.max(0, this.hp / this.maxHp);
        const hpColor = hpPercent > 0.5 ? '#2ecc71' : hpPercent > 0.25 ? '#f39c12' : '#e74c3c';
        
        ctx.fillStyle = hpColor;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth * hpPercent, barHeight, 3);
        ctx.fill();
        
        // 高光
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth * hpPercent, barHeight / 2, 3);
        ctx.fill();
    }
    
    takeDamage(damage) {
        if (this.invincible || this.state === 'dead') return 0;
        
        const actualDamage = Math.max(1, Math.floor(damage - this.defense * 0.3));
        this.hp -= actualDamage;
        
        if (this.hp <= 0) {
            this.hp = 0;
            this.state = 'dead';
        } else {
            this.state = 'hurt';
            this.stateTime = 0;
            this.invincible = true;
            this.invincibleTime = 0.4;
        }
        
        return actualDamage;
    }
    
    heal(amount) {
        const healed = Math.min(this.maxHp - this.hp, amount);
        this.hp += healed;
        return healed;
    }
    
    useMp(amount) {
        if (this.mp >= amount) {
            this.mp -= amount;
            return true;
        }
        return false;
    }
    
    isSkillReady(skillName) {
        return !this.skillCooldowns[skillName] || this.skillCooldowns[skillName] <= 0;
    }
    
    setSkillCooldown(skillName, time) {
        this.skillCooldowns[skillName] = time;
    }
    
    getDistance(other) {
        return Math.sqrt((this.x - other.x) ** 2 + (this.y - other.y) ** 2);
    }
}

/**
 * 投射物类 - 增强版，支持多种形状
 */
class Projectile {
    constructor(x, y, options = {}) {
        this.x = x;
        this.y = y;
        this.vx = options.vx || 0;
        this.vy = options.vy || 0;
        this.damage = options.damage || 10;
        this.color = options.color || '#ffff00';
        this.size = options.size || 12;
        this.owner = options.owner || null;
        this.active = true;
        this.trail = [];
        this.maxTrail = 12;
        this.critical = options.critical || false;
        this.skillLevel = options.skillLevel || 1;
        this.quality = options.quality || 'common';
        this.time = 0;
        this.rotation = 0;
        
        // 新增：投射物类型和飞行方式
        this.projectileType = options.projectileType || 'energy'; // sword, fireball, ice, thunder, energy
        this.attackDirection = options.attackDirection || 'horizontal'; // horizontal, fromAbove, curve
        this.targetX = options.targetX || null;
        this.targetY = options.targetY || null;
        this.startX = x;
        this.startY = y;
        this.flyProgress = 0;
        
        // 根据飞行方式调整速度
        if (this.attackDirection === 'fromAbove' && this.targetY !== null) {
            this.startY = this.targetY - 300; // 从目标头顶上方飞下来
            this.y = this.startY;
            this.vy = 500; // 向下飞
            this.vx = 0;
        } else if (this.attackDirection === 'curve') {
            this.curveAmplitude = 80;
            this.curveFreq = 3;
        }
        
        // 剑的朝向角度
        this.swordAngle = Math.atan2(this.vy, this.vx);
    }
    
    update(deltaTime) {
        this.time += deltaTime;
        this.flyProgress += deltaTime;
        
        if (this.projectileType === 'sword') {
            this.rotation = this.swordAngle; // 剑保持飞行方向
        } else {
            this.rotation += deltaTime * 10;
        }
        
        // 保存轨迹
        this.trail.unshift({x: this.x, y: this.y, size: this.size, angle: this.swordAngle});
        if (this.trail.length > this.maxTrail) this.trail.pop();
        
        // 曲线飞行
        if (this.attackDirection === 'curve') {
            const baseY = this.startY + (this.targetY - this.startY) * this.flyProgress;
            this.y = baseY + Math.sin(this.flyProgress * this.curveFreq * Math.PI) * this.curveAmplitude;
        }
        
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        
        // 更新剑的角度
        if (this.vx !== 0 || this.vy !== 0) {
            this.swordAngle = Math.atan2(this.vy, this.vx);
        }
    }
    
    render(ctx) {
        const qualityGlow = {
            'common': 1, 'uncommon': 1.2, 'rare': 1.5,
            'epic': 2, 'legendary': 2.5, 'mythic': 3
        };
        const glowMult = qualityGlow[this.quality] || 1;
        
        // 根据类型选择渲染方式
        switch (this.projectileType) {
            case 'sword':
                this.renderSword(ctx, glowMult);
                break;
            case 'fireball':
                this.renderFireball(ctx, glowMult);
                break;
            case 'ice':
                this.renderIce(ctx, glowMult);
                break;
            case 'thunder':
                this.renderThunder(ctx, glowMult);
                break;
            case 'palm':
                this.renderPalm(ctx, glowMult);
                break;
            default:
                this.renderEnergy(ctx, glowMult);
        }
    }
    
    // 渲染飞剑
    renderSword(ctx, glowMult) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.swordAngle);
        
        const swordLength = this.size * 4;
        const swordWidth = this.size * 0.8;
        
        // 剑光轨迹
        this.trail.forEach((pos, i) => {
            const alpha = (1 - i / this.maxTrail) * 0.4;
            ctx.save();
            ctx.translate(pos.x - this.x, pos.y - this.y);
            ctx.rotate(pos.angle - this.swordAngle);
            
            ctx.fillStyle = this.hexToRgba(this.color, alpha);
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 15 * glowMult * (1 - i / this.maxTrail);
            ctx.fillRect(-swordLength * 0.3, -swordWidth / 2, swordLength * 0.6, swordWidth);
            ctx.restore();
        });
        
        // 剑身发光
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 25 * glowMult;
        
        // 剑身渐变
        const gradient = ctx.createLinearGradient(-swordLength / 2, 0, swordLength / 2, 0);
        gradient.addColorStop(0, this.hexToRgba(this.color, 0.3));
        gradient.addColorStop(0.3, '#ffffff');
        gradient.addColorStop(0.5, this.color);
        gradient.addColorStop(1, '#ffffff');
        
        // 剑身主体
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(-swordLength / 2, 0);
        ctx.lineTo(-swordLength * 0.3, -swordWidth / 2);
        ctx.lineTo(swordLength * 0.4, -swordWidth / 3);
        ctx.lineTo(swordLength / 2, 0); // 剑尖
        ctx.lineTo(swordLength * 0.4, swordWidth / 3);
        ctx.lineTo(-swordLength * 0.3, swordWidth / 2);
        ctx.closePath();
        ctx.fill();
        
        // 剑刃高光
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.beginPath();
        ctx.moveTo(-swordLength * 0.2, -swordWidth * 0.1);
        ctx.lineTo(swordLength * 0.35, -swordWidth * 0.15);
        ctx.lineTo(swordLength * 0.35, swordWidth * 0.05);
        ctx.lineTo(-swordLength * 0.2, swordWidth * 0.1);
        ctx.closePath();
        ctx.fill();
        
        // 剑柄
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(-swordLength / 2 - 8, -3, 10, 6);
        
        // 剑格
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(-swordLength / 2 + 2, -swordWidth / 2 - 2, 4, swordWidth + 4);
        
        // 暴击剑气
        if (this.critical) {
            ctx.strokeStyle = '#ffff00';
            ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
                const offset = (i - 1) * 15;
                ctx.beginPath();
                ctx.moveTo(swordLength / 2, offset);
                ctx.lineTo(swordLength / 2 + 20 + Math.random() * 10, offset + (Math.random() - 0.5) * 10);
                ctx.stroke();
            }
        }
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }
    
    // 渲染火球
    renderFireball(ctx, glowMult) {
        // 火焰轨迹
        this.trail.forEach((pos, i) => {
            const alpha = (1 - i / this.maxTrail) * 0.6;
            const size = pos.size * (1 - i / this.maxTrail * 0.5);
            
            // 火焰颜色渐变（橙->红->黑）
            const colors = ['#ffaa00', '#ff6600', '#ff3300', '#aa0000'];
            const colorIdx = Math.min(Math.floor(i / 3), colors.length - 1);
            
            ctx.fillStyle = this.hexToRgba(colors[colorIdx], alpha);
            ctx.beginPath();
            ctx.arc(pos.x + (Math.random() - 0.5) * 5, pos.y + (Math.random() - 0.5) * 5, size, 0, Math.PI * 2);
            ctx.fill();
        });
        
        // 主火球
        ctx.shadowColor = '#ff4400';
        ctx.shadowBlur = 30 * glowMult;
        
        // 外层火焰
        const outerGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size * 1.5);
        outerGrad.addColorStop(0, '#ffffff');
        outerGrad.addColorStop(0.2, '#ffff00');
        outerGrad.addColorStop(0.5, '#ff6600');
        outerGrad.addColorStop(1, 'rgba(255, 0, 0, 0)');
        ctx.fillStyle = outerGrad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * 1.5, 0, Math.PI * 2);
        ctx.fill();
        
        // 内核
        const innerGrad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
        innerGrad.addColorStop(0, '#ffffff');
        innerGrad.addColorStop(0.5, '#ffff88');
        innerGrad.addColorStop(1, '#ff6600');
        ctx.fillStyle = innerGrad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        
        // 火星
        for (let i = 0; i < 5; i++) {
            const angle = this.rotation + i * Math.PI * 2 / 5;
            const dist = this.size * 1.2 + Math.random() * 8;
            ctx.fillStyle = `rgba(255, ${150 + Math.random() * 100}, 0, ${0.5 + Math.random() * 0.5})`;
            ctx.beginPath();
            ctx.arc(this.x + Math.cos(angle) * dist, this.y + Math.sin(angle) * dist, 2 + Math.random() * 3, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.shadowBlur = 0;
    }
    
    // 渲染冰锥
    renderIce(ctx, glowMult) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.swordAngle);
        
        const iceLength = this.size * 3;
        const iceWidth = this.size * 0.8;
        
        // 冰晶轨迹
        this.trail.forEach((pos, i) => {
            const alpha = (1 - i / this.maxTrail) * 0.4;
            ctx.fillStyle = `rgba(150, 220, 255, ${alpha})`;
            ctx.beginPath();
            ctx.arc(pos.x - this.x, pos.y - this.y, this.size * 0.5 * (1 - i / this.maxTrail), 0, Math.PI * 2);
            ctx.fill();
        });
        
        ctx.shadowColor = '#88ddff';
        ctx.shadowBlur = 20 * glowMult;
        
        // 冰锥主体
        const gradient = ctx.createLinearGradient(-iceLength / 2, 0, iceLength / 2, 0);
        gradient.addColorStop(0, 'rgba(150, 220, 255, 0.6)');
        gradient.addColorStop(0.5, 'rgba(200, 240, 255, 0.9)');
        gradient.addColorStop(1, '#ffffff');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(-iceLength / 2, 0);
        ctx.lineTo(-iceLength * 0.2, -iceWidth);
        ctx.lineTo(iceLength / 2, 0); // 尖端
        ctx.lineTo(-iceLength * 0.2, iceWidth);
        ctx.closePath();
        ctx.fill();
        
        // 冰晶纹理
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-iceLength * 0.3, 0);
        ctx.lineTo(iceLength * 0.3, 0);
        ctx.moveTo(0, -iceWidth * 0.5);
        ctx.lineTo(iceLength * 0.2, 0);
        ctx.lineTo(0, iceWidth * 0.5);
        ctx.stroke();
        
        // 冰霜粒子
        for (let i = 0; i < 4; i++) {
            const px = (Math.random() - 0.5) * iceLength;
            const py = (Math.random() - 0.5) * iceWidth * 2;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.beginPath();
            ctx.arc(px, py, 1 + Math.random() * 2, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }
    
    // 渲染雷电
    renderThunder(ctx, glowMult) {
        ctx.save();
        ctx.translate(this.x, this.y);
        
        ctx.shadowColor = '#8888ff';
        ctx.shadowBlur = 25 * glowMult;
        
        // 电球核心
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.size);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.3, '#aaaaff');
        gradient.addColorStop(1, 'rgba(100, 100, 255, 0.5)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, this.size, 0, Math.PI * 2);
        ctx.fill();
        
        // 闪电分支
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
            const angle = this.rotation + i * Math.PI / 3;
            let px = 0, py = 0;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            const segments = 3 + Math.floor(Math.random() * 2);
            for (let j = 0; j < segments; j++) {
                const dist = (this.size * 0.5 + this.size * 0.8 * j / segments);
                px = Math.cos(angle + (Math.random() - 0.5) * 0.5) * dist;
                py = Math.sin(angle + (Math.random() - 0.5) * 0.5) * dist;
                ctx.lineTo(px, py);
            }
            ctx.stroke();
            
            // 分叉
            if (Math.random() > 0.5) {
                ctx.beginPath();
                ctx.moveTo(px * 0.7, py * 0.7);
                ctx.lineTo(px + (Math.random() - 0.5) * 20, py + (Math.random() - 0.5) * 20);
                ctx.stroke();
            }
        }
        
        // 电火花
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 8; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = this.size + Math.random() * this.size * 0.5;
            ctx.beginPath();
            ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, 1 + Math.random() * 2, 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }
    
    // 渲染掌力
    renderPalm(ctx, glowMult) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.swordAngle);
        
        // 掌力波纹轨迹
        this.trail.forEach((pos, i) => {
            const alpha = (1 - i / this.maxTrail) * 0.3;
            ctx.strokeStyle = this.hexToRgba(this.color, alpha);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(pos.x - this.x, pos.y - this.y, this.size * (1 + i * 0.1), 0, Math.PI * 2);
            ctx.stroke();
        });
        
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 20 * glowMult;
        
        // 掌印形状
        const palmSize = this.size * 1.5;
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, palmSize);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.4, this.color);
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, palmSize, 0, Math.PI * 2);
        ctx.fill();
        
        // 内部旋涡
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
            const startAngle = this.rotation + i * Math.PI * 2 / 3;
            ctx.arc(0, 0, palmSize * 0.5 * (i + 1) / 3, startAngle, startAngle + Math.PI);
        }
        ctx.stroke();
        
        ctx.shadowBlur = 0;
        ctx.restore();
    }
    
    // 渲染能量球（默认）
    renderEnergy(ctx, glowMult) {
        // 绘制炫酷轨迹
        this.trail.forEach((pos, i) => {
            const alpha = (1 - i / this.maxTrail) * 0.6;
            const size = pos.size * (1 - i / this.maxTrail * 0.7);
            
            if (this.quality !== 'common') {
                ctx.shadowColor = this.color;
                ctx.shadowBlur = 10 * glowMult;
            }
            
            ctx.fillStyle = this.hexToRgba(this.color, alpha);
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, size, 0, Math.PI * 2);
            ctx.fill();
            
            if (i % 2 === 0 && this.skillLevel >= 2) {
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
                ctx.beginPath();
                ctx.arc(pos.x + (Math.random() - 0.5) * 10, pos.y + (Math.random() - 0.5) * 10, 2, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        ctx.shadowBlur = 0;
        
        // 外层光环
        if (this.quality === 'legendary' || this.quality === 'mythic') {
            const ringSize = this.size * 1.8 + Math.sin(this.time * 15) * 3;
            ctx.strokeStyle = this.hexToRgba(this.color, 0.4);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, ringSize, 0, Math.PI * 2);
            ctx.stroke();
            
            if (this.quality === 'mythic') {
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.beginPath();
                ctx.arc(this.x, this.y, ringSize + 5, this.rotation, this.rotation + Math.PI);
                ctx.stroke();
            }
        }
        
        // 主体发光
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 20 * glowMult;
        
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.3, this.color);
        gradient.addColorStop(1, this.hexToRgba(this.color, 0.5));
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        
        // 暴击效果
        if (this.critical) {
            ctx.strokeStyle = '#ffff00';
            ctx.lineWidth = 3;
            ctx.beginPath();
            for (let i = 0; i < 4; i++) {
                const angle = this.rotation + (Math.PI / 2) * i;
                ctx.moveTo(this.x + Math.cos(angle) * this.size * 0.8, this.y + Math.sin(angle) * this.size * 0.8);
                ctx.lineTo(this.x + Math.cos(angle) * this.size * 1.5, this.y + Math.sin(angle) * this.size * 1.5);
            }
            ctx.stroke();
        }
        
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(this.x - this.size * 0.2, this.y - this.size * 0.2, this.size * 0.35, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.shadowBlur = 0;
    }
    
    hexToRgba(hex, alpha) {
        if (hex.startsWith('rgba')) return hex;
        if (hex.startsWith('rgb')) return hex.replace('rgb', 'rgba').replace(')', `, ${alpha})`);
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        if (result) {
            return `rgba(${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}, ${alpha})`;
        }
        return `rgba(255, 255, 255, ${alpha})`;
    }
    
    checkCollision(target) {
        const dx = this.x - target.x;
        const dy = this.y - target.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        return dist < this.size + target.width / 2;
    }
}

/**
 * 粒子类
 */
class Particle {
    constructor(x, y, options = {}) {
        this.x = x;
        this.y = y;
        this.vx = options.vx || 0;
        this.vy = options.vy || 0;
        this.color = options.color || '#ffffff';
        this.size = options.size || 3;
        this.life = options.life || 1;
        this.maxLife = this.life;
        this.glow = options.glow || false;
        this.trail = options.trail || false;
        this.gravity = options.gravity || 0;
        this.trailPositions = [];
    }
    
    update(deltaTime) {
        if (this.trail) {
            this.trailPositions.unshift({x: this.x, y: this.y});
            if (this.trailPositions.length > 5) this.trailPositions.pop();
        }
        
        this.vy += this.gravity * deltaTime;
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
        this.life -= deltaTime;
        
        // 摩擦
        this.vx *= 0.98;
        this.vy *= 0.98;
    }
    
    render(ctx) {
        const alpha = Math.max(0, this.life / this.maxLife);
        const size = this.size * alpha;
        
        if (this.trail) {
            this.trailPositions.forEach((pos, i) => {
                const a = alpha * (1 - i / 5);
                ctx.fillStyle = this.color.includes('rgba') ? this.color : `rgba(${this.hexToRgb(this.color)}, ${a})`;
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, size * (1 - i * 0.15), 0, Math.PI * 2);
                ctx.fill();
            });
        }
        
        if (this.glow) {
            ctx.shadowColor = this.color;
            ctx.shadowBlur = 10;
        }
        
        ctx.fillStyle = this.color.includes('rgba') ? this.color : `rgba(${this.hexToRgb(this.color)}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    }
    
    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '255, 255, 255';
    }
}

// 导出到全局
window.GameEngine = GameEngine;
window.Character = Character;
window.Projectile = Projectile;
window.Particle = Particle;
