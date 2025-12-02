/**
 * 剑来·修仙录 - 战斗系统 (增强版)
 */

let engine;
let player;
let enemy;
let gameState = {
    character: null,
    selectedMonster: null,
    combo: 0,
    comboTimer: 0,
    isPaused: false,
    battleEnded: false,
    rewards: { exp: 0, stones: 0 }
};

const input = {
    moveX: 0,
    moveY: 0,
    keys: {},
    touching: false
};

// ==================== 初始化 ====================

document.addEventListener('DOMContentLoaded', async () => {
    await loadCharacter();
    await loadMonsters();
    initInput();
    initButtons();
});

async function loadCharacter() {
    try {
        const response = await api.get('/api/character');
        if (response.success) {
            gameState.character = response.character;
            updatePlayerStatus();
        }
    } catch (error) {
        console.error('加载角色失败:', error);
    }
}

async function loadMonsters() {
    try {
        const response = await api.get('/api/monsters');
        if (response.success) {
            renderMonsterList(response.monsters);
        }
    } catch (error) {
        console.error('加载怪物失败:', error);
    }
}

function renderMonsterList(monsters) {
    const listEl = document.getElementById('monsterList');
    
    listEl.innerHTML = monsters.map(monster => `
        <div class="monster-card ${monster.type}" onclick='selectMonster(${JSON.stringify(monster)})'>
            <div class="monster-header">
                <span class="monster-name">${monster.name}</span>
                <span class="monster-type ${monster.type}">
                    ${monster.type === 'normal' ? '普通' : monster.type === 'elite' ? '精英' : 'BOSS'}
                </span>
            </div>
            <div class="monster-stats">
                <span>❤️ ${monster.hp}</span>
                <span>⚔️ ${monster.attack}</span>
                <span>🛡️ ${monster.defense}</span>
            </div>
            <div class="monster-rewards">
                🎁 ${monster.exp_reward} 经验 | ${monster.stone_reward} 灵石
            </div>
        </div>
    `).join('');
}

function selectMonster(monster) {
    gameState.selectedMonster = monster;
    document.getElementById('monsterSelect').style.display = 'none';
    startBattle();
}

// ==================== 输入处理 ====================

function initInput() {
    // 虚拟摇杆
    const joystickBase = document.getElementById('joystickBase');
    const joystickStick = document.getElementById('joystickStick');
    
    if (joystickBase) {
        const maxDist = 40;
        
        const handleJoystick = (clientX, clientY) => {
            const rect = joystickBase.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            
            let dx = clientX - centerX;
            let dy = clientY - centerY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist > maxDist) {
                dx = (dx / dist) * maxDist;
                dy = (dy / dist) * maxDist;
            }
            
            joystickStick.style.transform = `translate(${dx}px, ${dy}px)`;
            
            input.moveX = dx / maxDist;
            input.moveY = dy / maxDist;
        };
        
        const resetJoystick = () => {
            joystickStick.style.transform = 'translate(0, 0)';
            input.moveX = 0;
            input.moveY = 0;
            input.touching = false;
        };
        
        joystickBase.addEventListener('touchstart', (e) => {
            e.preventDefault();
            input.touching = true;
            handleJoystick(e.touches[0].clientX, e.touches[0].clientY);
        });
        
        joystickBase.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (input.touching) {
                handleJoystick(e.touches[0].clientX, e.touches[0].clientY);
            }
        });
        
        joystickBase.addEventListener('touchend', resetJoystick);
        joystickBase.addEventListener('touchcancel', resetJoystick);
        
        // 鼠标支持
        joystickBase.addEventListener('mousedown', (e) => {
            input.touching = true;
            handleJoystick(e.clientX, e.clientY);
        });
        
        document.addEventListener('mousemove', (e) => {
            if (input.touching) handleJoystick(e.clientX, e.clientY);
        });
        
        document.addEventListener('mouseup', resetJoystick);
    }
    
    // 键盘控制
    document.addEventListener('keydown', (e) => {
        input.keys[e.key.toLowerCase()] = true;
        updateKeyboardInput();
        
        if (e.key === ' ' || e.key === 'j') doAttack();
    });
    
    document.addEventListener('keyup', (e) => {
        input.keys[e.key.toLowerCase()] = false;
        updateKeyboardInput();
    });
}

function updateKeyboardInput() {
    let x = 0, y = 0;
    if (input.keys['w'] || input.keys['arrowup']) y -= 1;
    if (input.keys['s'] || input.keys['arrowdown']) y += 1;
    if (input.keys['a'] || input.keys['arrowleft']) x -= 1;
    if (input.keys['d'] || input.keys['arrowright']) x += 1;
    
    if (!input.touching) {
        input.moveX = x;
        input.moveY = y;
    }
}

function initButtons() {
    // 攻击按钮
    const attackBtn = document.getElementById('btnAttack');
    if (attackBtn) {
        attackBtn.addEventListener('touchstart', (e) => { e.preventDefault(); doAttack(); });
        attackBtn.addEventListener('click', doAttack);
    }
    
    // 暂停按钮
    document.getElementById('pauseBtn')?.addEventListener('click', togglePause);
    document.getElementById('resumeBtn')?.addEventListener('click', togglePause);
    document.getElementById('retreatBtn')?.addEventListener('click', retreat);
    document.getElementById('continueBtn')?.addEventListener('click', continueBattle);
}

// ==================== 战斗系统 ====================

function startBattle() {
    engine = new GameEngine('gameCanvas');
    
    const char = gameState.character;
    const monster = gameState.selectedMonster;
    
    // 创建玩家
    player = new PlayerCharacter(
        engine.width * 0.25,
        engine.bounds.bottom - 60,
        {
            name: char.name,
            maxHp: char.max_hp,
            hp: char.current_hp,
            maxMp: char.max_mp,
            mp: char.current_mp,
            attack: char.attack,
            defense: char.defense,
            color: '#00aaff',
            skills: char.skills || []
        }
    );
    
    // 创建敌人
    enemy = new EnemyCharacter(
        engine.width * 0.75,
        engine.bounds.bottom - 60,
        {
            name: monster.name,
            maxHp: monster.hp,
            hp: monster.hp,
            attack: monster.attack,
            defense: monster.defense,
            color: monster.type === 'boss' ? '#ff0000' : monster.type === 'elite' ? '#ffa500' : '#ff4444',
            aiPattern: monster.ai_pattern || 'aggressive',
            type: monster.type
        }
    );
    
    engine.addEntity(player);
    engine.addEntity(enemy);
    
    gameState.rewards = {
        exp: monster.exp_reward,
        stones: monster.stone_reward
    };
    gameState.battleEnded = false;
    gameState.combo = 0;
    
    // 生成技能按钮
    generateSkillButtons(char.skills || []);
    
    // 显示敌人状态
    document.getElementById('enemyStatus').style.display = 'block';
    document.getElementById('enemyName').textContent = monster.name;
    
    engine.start();
    battleLoop();
}

function battleLoop() {
    if (!engine || !engine.running) return;
    if (gameState.isPaused || gameState.battleEnded) {
        requestAnimationFrame(battleLoop);
        return;
    }
    
    // 连击计时
    if (gameState.combo > 0) {
        gameState.comboTimer -= engine.deltaTime;
        if (gameState.comboTimer <= 0) {
            gameState.combo = 0;
            document.getElementById('comboCounter').style.display = 'none';
        }
    }
    
    // 玩家移动
    player.vx = input.moveX * player.speed;
    player.vy = input.moveY * player.speed;
    
    if (input.moveX !== 0 || input.moveY !== 0) {
        player.state = 'walk';
    } else if (player.state === 'walk') {
        player.state = 'idle';
    }
    
    // 边界限制
    player.x = Math.max(engine.bounds.left + player.width/2, Math.min(engine.bounds.right - player.width/2, player.x));
    player.y = Math.max(engine.bounds.top + player.height/2, Math.min(engine.bounds.bottom - player.height/2, player.y));
    enemy.x = Math.max(engine.bounds.left + enemy.width/2, Math.min(engine.bounds.right - enemy.width/2, enemy.x));
    enemy.y = Math.max(engine.bounds.top + enemy.height/2, Math.min(engine.bounds.bottom - enemy.height/2, enemy.y));
    
    // 敌人AI
    enemy.updateAI(player, engine);
    
    // 投射物碰撞
    engine.projectiles.forEach(proj => {
        if (proj.owner === player && proj.checkCollision(enemy)) {
            const damage = enemy.takeDamage(proj.damage);
            showDamageNumber(enemy.x, enemy.y - 50, damage, proj.critical ? 'critical' : 'enemy-damage');
            engine.createParticleBurst(enemy.x, enemy.y, proj.color, 20);
            proj.active = false;
            
            gameState.combo++;
            gameState.comboTimer = 2.5;
            updateComboCounter();
        }
        
        if (proj.owner === enemy && proj.checkCollision(player)) {
            const damage = player.takeDamage(proj.damage);
            showDamageNumber(player.x, player.y - 50, damage, 'player-damage');
            engine.createParticleBurst(player.x, player.y, '#ff0000', 15);
            proj.active = false;
            gameState.combo = 0;
            document.getElementById('comboCounter').style.display = 'none';
        }
    });
    
    // 更新UI
    updatePlayerStatus();
    updateEnemyStatus();
    updateSkillCooldowns();
    
    // 检查结果
    if (enemy.hp <= 0 && !gameState.battleEnded) {
        endBattle(true);
    } else if (player.hp <= 0 && !gameState.battleEnded) {
        endBattle(false);
    }
    
    requestAnimationFrame(battleLoop);
}

// ==================== 玩家角色 ====================

class PlayerCharacter extends Character {
    constructor(x, y, options) {
        super(x, y, options);
        this.skills = options.skills || [];
    }
    
    drawBody(ctx) {
        const hw = this.width / 2;
        const hh = this.height / 2;
        
        // 修士长袍
        const gradient = ctx.createLinearGradient(-hw, -hh, hw, hh);
        gradient.addColorStop(0, '#1a5276');
        gradient.addColorStop(1, '#0e3a5c');
        ctx.fillStyle = gradient;
        
        ctx.beginPath();
        ctx.moveTo(-hw + 12, -hh + 35);
        ctx.lineTo(-hw + 5, hh - 8);
        ctx.lineTo(hw - 5, hh - 8);
        ctx.lineTo(hw - 12, -hh + 35);
        ctx.closePath();
        ctx.fill();
        
        // 内衬
        ctx.fillStyle = '#2980b9';
        ctx.beginPath();
        ctx.moveTo(-8, -hh + 40);
        ctx.lineTo(-12, hh - 8);
        ctx.lineTo(12, hh - 8);
        ctx.lineTo(8, -hh + 40);
        ctx.closePath();
        ctx.fill();
        
        // 头部
        ctx.fillStyle = '#f5d7a3';
        ctx.beginPath();
        ctx.arc(0, -hh + 18, 16, 0, Math.PI * 2);
        ctx.fill();
        
        // 头发
        ctx.fillStyle = '#2c3e50';
        ctx.beginPath();
        ctx.arc(0, -hh + 12, 16, Math.PI, 0);
        ctx.fill();
        
        // 发髻
        ctx.beginPath();
        ctx.ellipse(0, -hh - 2, 7, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // 眼睛
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(-5, -hh + 18, 2.5, 0, Math.PI * 2);
        ctx.arc(5, -hh + 18, 2.5, 0, Math.PI * 2);
        ctx.fill();
        
        // 武器 (攻击状态)
        if (this.state === 'attack') {
            ctx.save();
            ctx.translate(hw - 5, -10);
            ctx.rotate(-0.4 + Math.sin(this.stateTime * 20) * 0.3);
            
            // 剑身
            ctx.fillStyle = '#e0e0e0';
            ctx.fillRect(0, -3, 55, 6);
            
            // 剑锋
            ctx.beginPath();
            ctx.moveTo(55, -3);
            ctx.lineTo(65, 0);
            ctx.lineTo(55, 3);
            ctx.closePath();
            ctx.fill();
            
            // 剑柄
            ctx.fillStyle = '#8b4513';
            ctx.fillRect(-12, -4, 12, 8);
            
            // 剑气
            ctx.strokeStyle = 'rgba(0, 200, 255, 0.6)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.lineTo(60, 0);
            ctx.stroke();
            
            ctx.restore();
        }
    }
}

// ==================== 敌人角色 ====================

class EnemyCharacter extends Character {
    constructor(x, y, options) {
        super(x, y, options);
        this.aiPattern = options.aiPattern || 'aggressive';
        this.aiTimer = 0;
        this.aiState = 'idle';
        this.attackCooldown = 0;
        this.type = options.type || 'normal';
    }
    
    drawBody(ctx) {
        const hw = this.width / 2;
        const hh = this.height / 2;
        
        // 妖气身体
        const gradient = ctx.createLinearGradient(-hw, -hh, hw, hh);
        gradient.addColorStop(0, this.color);
        gradient.addColorStop(1, this.darkenColor(this.color, 0.5));
        ctx.fillStyle = gradient;
        
        ctx.beginPath();
        ctx.moveTo(-hw + 8, -hh + 28);
        ctx.quadraticCurveTo(-hw - 5, 0, -hw + 10, hh - 8);
        ctx.lineTo(hw - 10, hh - 8);
        ctx.quadraticCurveTo(hw + 5, 0, hw - 8, -hh + 28);
        ctx.closePath();
        ctx.fill();
        
        // 头部
        ctx.beginPath();
        ctx.arc(0, -hh + 18, 20, 0, Math.PI * 2);
        ctx.fill();
        
        // BOSS特效 - 光环
        if (this.type === 'boss') {
            ctx.strokeStyle = 'rgba(255, 50, 50, 0.5)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, 50 + Math.sin(Date.now() / 200) * 5, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        // 角
        ctx.fillStyle = '#4a0000';
        ctx.beginPath();
        ctx.moveTo(-12, -hh + 8);
        ctx.lineTo(-18, -hh - 18);
        ctx.lineTo(-8, -hh + 8);
        ctx.closePath();
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(12, -hh + 8);
        ctx.lineTo(18, -hh - 18);
        ctx.lineTo(8, -hh + 8);
        ctx.closePath();
        ctx.fill();
        
        // 发光眼睛
        ctx.fillStyle = '#ffff00';
        ctx.shadowColor = '#ffff00';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(-7, -hh + 16, 5, 0, Math.PI * 2);
        ctx.arc(7, -hh + 16, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // 瞳孔
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(-7, -hh + 16, 2, 0, Math.PI * 2);
        ctx.arc(7, -hh + 16, 2, 0, Math.PI * 2);
        ctx.fill();
        
        // 攻击爪子
        if (this.state === 'attack') {
            ctx.save();
            ctx.translate(hw, -5);
            ctx.rotate(-0.3);
            ctx.fillStyle = this.color;
            ctx.fillRect(0, -8, 35, 16);
            
            // 爪尖
            ctx.fillStyle = '#fff';
            for (let i = 0; i < 3; i++) {
                ctx.beginPath();
                ctx.moveTo(35, -6 + i * 6);
                ctx.lineTo(48, -8 + i * 6);
                ctx.lineTo(35, -4 + i * 6);
                ctx.closePath();
                ctx.fill();
            }
            ctx.restore();
        }
    }
    
    darkenColor(color, factor) {
        const hex = color.replace('#', '');
        const r = Math.floor(parseInt(hex.substr(0, 2), 16) * factor);
        const g = Math.floor(parseInt(hex.substr(2, 2), 16) * factor);
        const b = Math.floor(parseInt(hex.substr(4, 2), 16) * factor);
        return `rgb(${r}, ${g}, ${b})`;
    }
    
    updateAI(target, engine) {
        this.aiTimer += engine.deltaTime;
        this.attackCooldown -= engine.deltaTime;
        
        const dist = this.getDistance(target);
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        
        // 面向玩家
        this.facing = dx > 0 ? 1 : -1;
        
        switch (this.aiPattern) {
            case 'aggressive':
                if (dist > 80) {
                    this.vx = (dx / dist) * this.speed * 0.6;
                    this.vy = (dy / dist) * this.speed * 0.6;
                    this.state = 'walk';
                } else {
                    this.vx = 0;
                    this.vy = 0;
                    if (this.attackCooldown <= 0) {
                        this.doMeleeAttack(target, engine);
                    }
                }
                break;
                
            case 'defensive':
                if (dist < 120) {
                    this.vx = -(dx / dist) * this.speed * 0.4;
                    this.vy = -(dy / dist) * this.speed * 0.4;
                    this.state = 'walk';
                } else if (dist < 200) {
                    this.vx = 0;
                    this.vy = 0;
                    if (this.attackCooldown <= 0) {
                        this.doRangedAttack(target, engine);
                    }
                } else {
                    this.vx = (dx / dist) * this.speed * 0.3;
                    this.vy = (dy / dist) * this.speed * 0.3;
                    this.state = 'walk';
                }
                break;
                
            case 'ranged':
                const idealDist = 180;
                if (dist < idealDist - 30) {
                    this.vx = -(dx / dist) * this.speed * 0.5;
                    this.vy = -(dy / dist) * this.speed * 0.5;
                    this.state = 'walk';
                } else if (dist > idealDist + 30) {
                    this.vx = (dx / dist) * this.speed * 0.4;
                    this.vy = (dy / dist) * this.speed * 0.4;
                    this.state = 'walk';
                } else {
                    this.vx = 0;
                    this.vy = 0;
                    if (this.attackCooldown <= 0) {
                        this.doRangedAttack(target, engine);
                    }
                }
                break;
        }
    }
    
    doMeleeAttack(target, engine) {
        this.state = 'attack';
        this.stateTime = 0;
        this.attackCooldown = 1.2 + Math.random() * 0.5;
        
        // 近战伤害
        setTimeout(() => {
            if (this.getDistance(target) < 100) {
                const damage = target.takeDamage(this.attack);
                showDamageNumber(target.x, target.y - 50, damage, 'player-damage');
                engine.createParticleBurst(target.x, target.y, '#ff0000', 15);
                gameState.combo = 0;
                document.getElementById('comboCounter').style.display = 'none';
            }
        }, 200);
    }
    
    doRangedAttack(target, engine) {
        this.state = 'attack';
        this.stateTime = 0;
        this.attackCooldown = 1.5 + Math.random() * 0.8;
        
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const speed = 280;
        
        setTimeout(() => {
            engine.addProjectile(new Projectile(this.x + this.facing * 30, this.y - 10, {
                vx: (dx / dist) * speed,
                vy: (dy / dist) * speed,
                damage: this.attack * 0.8,
                color: '#ff4444',
                size: 10,
                owner: this
            }));
            engine.createSkillEffect(this.x + this.facing * 30, this.y - 10, '#ff4444', 'burst');
        }, 150);
    }
}

// ==================== 攻击 & 技能 ====================

function doAttack() {
    if (!player || player.state === 'dead' || gameState.isPaused || gameState.battleEnded) return;
    
    player.state = 'attack';
    player.stateTime = 0;
    player.glowIntensity = 1;
    
    const damage = player.attack * (1 + Math.random() * 0.3);
    const critical = Math.random() < 0.15;
    const finalDamage = critical ? damage * 1.8 : damage;
    
    // 攻击方向
    const targetX = player.x + player.facing * 80;
    const targetY = player.y;
    
    // 发射剑气投射物（普攻也是剑形）
    engine.addProjectile(new Projectile(player.x + player.facing * 30, player.y - 15, {
        vx: player.facing * 450,
        vy: 0,
        damage: finalDamage,
        color: '#00e5ff',
        size: 10,
        owner: player,
        critical: critical,
        projectileType: 'sword', // 使用剑形投射物
        attackDirection: 'horizontal',
        skillLevel: 1,
        quality: 'common'
    }));
    
    // 普攻特效
    engine.createSkillEffect(player.x + player.facing * 40, player.y - 10, '#00e5ff', 'slash', {
        intensity: 0.6,
        level: 1
    });
    
    // 添加攻击音效粒子
    for (let i = 0; i < 5; i++) {
        engine.addParticle(new Particle(player.x + player.facing * 50, player.y - 10 + (Math.random() - 0.5) * 30, {
            vx: player.facing * (100 + Math.random() * 100),
            vy: (Math.random() - 0.5) * 60,
            color: '#ffffff',
            size: 2 + Math.random() * 2,
            life: 0.2,
            glow: true
        }));
    }
}

function useSkill(skillName) {
    if (!player || player.state === 'dead' || gameState.isPaused || gameState.battleEnded) return;
    
    const skill = gameState.character.skills?.find(s => s.name === skillName);
    if (!skill) return;
    
    if (!player.isSkillReady(skillName)) {
        showDamageNumber(player.x, player.y - 60, '冷却中', 'cooldown');
        return;
    }
    
    // 根据品质计算实际消耗
    const mpCost = getSkillMpCost(skill);
    if (!player.useMp(mpCost)) {
        showDamageNumber(player.x, player.y - 60, '灵力不足', 'player-damage');
        return;
    }
    
    player.state = 'attack';
    player.stateTime = 0;
    
    const skillLevel = skill.level || 1;
    const quality = skill.quality || 'common';
    
    // 根据品质设置光效强度
    const glowByQuality = {
        'common': 1.0, 'uncommon': 1.3, 'rare': 1.6, 
        'epic': 2.0, 'legendary': 2.5, 'mythic': 3.5
    };
    player.glowIntensity = (glowByQuality[quality] || 1.0) + skillLevel * 0.2;
    player.setSkillCooldown(skillName, skill.cooldown);
    
    // 计算伤害，应用品质和等级加成
    const damageMult = getSkillDamageMultiplier(skill);
    const baseDamage = player.attack * skill.damage * damageMult;
    const critChance = 0.1 + skillLevel * 0.03 + (quality === 'legendary' ? 0.1 : quality === 'mythic' ? 0.2 : 0);
    const critical = Math.random() < critChance;
    const critMult = quality === 'mythic' ? 3.0 : quality === 'legendary' ? 2.5 : 2.0;
    const finalDamage = critical ? baseDamage * critMult : baseDamage;
    
    // 根据技能类型和品质选择特效
    const effectColor = getSkillEffectColor(skill.type, quality);
    const effectType = getAdvancedEffectType(skill.type, quality, skillLevel);
    const effectIntensity = 1 + (skillLevel * 0.2) + (glowByQuality[quality] - 1) * 0.5;
    const effectExtras = getEnhancedEffectExtras(skill, quality, skillLevel);
    
    // 高品质技能屏幕震动
    if (quality === 'epic' || quality === 'legendary' || quality === 'mythic') {
        createScreenShake(quality === 'mythic' ? 12 : quality === 'legendary' ? 8 : 5);
    }
    
    // 不同技能类型的处理
    if (skill.type === 'ranged' || skill.type === 'melee') {
        handleMeleeRangedSkill(skill, finalDamage, critical, effectColor, effectIntensity, skillLevel, quality, effectExtras);
    } else if (skill.type === 'aoe' || skill.type === 'thunder' || skill.type === 'fire' || skill.type === 'ice') {
        handleAoeSkill(skill, finalDamage, critical, effectColor, effectType, effectIntensity, skillLevel, quality, effectExtras);
    } else if (skill.type === 'heal') {
        handleHealSkill(skill, skillLevel, quality, effectExtras);
    }
    
    // 通用施法特效
    engine.createSkillEffect(player.x + player.facing * 40, player.y - 10, effectColor, 'slash', {
        level: skillLevel,
        intensity: effectIntensity,
        ...effectExtras
    });
    
    // 高品质技能全屏效果
    if (skillLevel >= 4 || quality === 'legendary' || quality === 'mythic') {
        createScreenFlash(effectColor, quality === 'mythic' ? 0.4 : 0.25);
    }
    
    // 神话品质持续特效
    if (quality === 'mythic') {
        createMythicEffect(player.x, player.y, effectColor);
    }
}

// 处理近战/远程技能 - 根据技能名称智能选择投射物类型
function handleMeleeRangedSkill(skill, finalDamage, critical, effectColor, effectIntensity, skillLevel, quality, extraEffects = {}) {
    const projSize = 12 + skill.damage * 3 + skillLevel * 2 + (quality === 'mythic' ? 8 : quality === 'legendary' ? 5 : 0);
    const projSpeed = 450 + skillLevel * 30 + (quality === 'legendary' ? 100 : quality === 'mythic' ? 150 : 0);
    
    // 根据技能名称智能判断投射物类型和飞行方式
    const skillInfo = getSkillProjectileInfo(skill.name);
    const projectileType = skillInfo.type;
    const attackDirection = skillInfo.direction;
    const projectileColor = skillInfo.color || effectColor;
    
    // 根据攻击方向创建投射物
    if (attackDirection === 'fromAbove') {
        // 从头顶飞下
        createFromAboveProjectile(skill, finalDamage, critical, projectileColor, projSize, skillLevel, quality, projectileType);
    } else if (attackDirection === 'multi') {
        // 多重投射（如剑气纵横）
        createMultiProjectile(skill, finalDamage, critical, projectileColor, projSize, projSpeed, skillLevel, quality, projectileType);
    } else {
        // 正面水平飞行
        createHorizontalProjectile(skill, finalDamage, critical, projectileColor, projSize, projSpeed, skillLevel, quality, projectileType);
    }
    
    // 根据技能类型创建对应特效
    const effectType = getSkillEffectTypeByName(skill.name);
    const effectOptions = {
        facing: player.facing,
        level: skillLevel,
        intensity: effectIntensity,
        ...extraEffects
    };
    engine.createSkillEffect(player.x + player.facing * 40, player.y - 10, projectileColor, effectType, effectOptions);
}

// 根据技能名称获取投射物信息
function getSkillProjectileInfo(skillName) {
    // 飞剑类技能
    if (skillName.includes('飞剑') || skillName.includes('御剑')) {
        return { 
            type: 'sword', 
            direction: Math.random() > 0.5 ? 'horizontal' : 'fromAbove',
            color: '#00e5ff'
        };
    }
    
    // 剑气类技能
    if (skillName.includes('剑气') || skillName.includes('剑诀')) {
        return { 
            type: 'sword', 
            direction: 'multi',
            color: '#88ffff'
        };
    }
    
    // 普通剑术
    if (skillName.includes('剑')) {
        return { 
            type: 'sword', 
            direction: 'horizontal',
            color: '#00e5ff'
        };
    }
    
    // 雷法技能
    if (skillName.includes('雷') || skillName.includes('电') || skillName.includes('霹雳')) {
        return { 
            type: 'thunder', 
            direction: 'fromAbove',
            color: '#8888ff'
        };
    }
    
    // 火法技能
    if (skillName.includes('火') || skillName.includes('烈焰') || skillName.includes('焚')) {
        return { 
            type: 'fireball', 
            direction: 'horizontal',
            color: '#ff4400'
        };
    }
    
    // 冰法技能
    if (skillName.includes('冰') || skillName.includes('霜') || skillName.includes('寒')) {
        return { 
            type: 'ice', 
            direction: 'horizontal',
            color: '#88ddff'
        };
    }
    
    // 掌法技能
    if (skillName.includes('掌') || skillName.includes('拳') || skillName.includes('指')) {
        return { 
            type: 'palm', 
            direction: 'horizontal',
            color: '#ffdd00'
        };
    }
    
    // 默认能量弹
    return { 
        type: 'energy', 
        direction: 'horizontal',
        color: '#00ffff'
    };
}

// 创建从头顶飞下的投射物
function createFromAboveProjectile(skill, finalDamage, critical, color, size, skillLevel, quality, projectileType) {
    const targetX = enemy.x;
    const targetY = enemy.y - 30;
    const startY = targetY - 350;
    
    // 主投射物
    engine.addProjectile(new Projectile(targetX + (Math.random() - 0.5) * 30, startY, {
        vx: 0,
        vy: 600,
        damage: finalDamage,
        color: color,
        size: size,
        owner: player,
        critical: critical,
        skillLevel: skillLevel,
        quality: quality,
        projectileType: projectileType,
        attackDirection: 'fromAbove',
        targetX: targetX,
        targetY: targetY
    }));
    
    // 高品质额外投射物
    if (quality === 'epic' || quality === 'legendary' || quality === 'mythic') {
        const extraCount = quality === 'mythic' ? 4 : quality === 'legendary' ? 2 : 1;
        for (let i = 0; i < extraCount; i++) {
            setTimeout(() => {
                engine.addProjectile(new Projectile(targetX + (i - extraCount/2) * 40 + (Math.random() - 0.5) * 20, startY - 50, {
                    vx: (Math.random() - 0.5) * 50,
                    vy: 550 + Math.random() * 100,
                    damage: finalDamage * 0.4,
                    color: color,
                    size: size * 0.7,
                    owner: player,
                    critical: false,
                    skillLevel: skillLevel,
                    quality: quality,
                    projectileType: projectileType,
                    attackDirection: 'fromAbove'
                }));
            }, i * 100);
        }
    }
    
    // 天空光柱预警效果
    createSkyBeam(targetX, targetY, color, quality);
}

// 创建多重投射物
function createMultiProjectile(skill, finalDamage, critical, color, size, speed, skillLevel, quality, projectileType) {
    const baseCount = 3 + skillLevel;
    const count = quality === 'mythic' ? baseCount + 4 : quality === 'legendary' ? baseCount + 2 : baseCount;
    const spreadAngle = Math.PI / 4; // 45度扇形
    
    for (let i = 0; i < count; i++) {
        const angle = -spreadAngle / 2 + (spreadAngle / (count - 1)) * i;
        const delay = i * 50;
        
        setTimeout(() => {
            engine.addProjectile(new Projectile(player.x + player.facing * 30, player.y - 15, {
                vx: player.facing * speed * Math.cos(angle),
                vy: speed * Math.sin(angle) * 0.5,
                damage: finalDamage / count * 1.5,
                color: color,
                size: size * 0.8,
                owner: player,
                critical: i === Math.floor(count / 2) ? critical : false, // 中间一发可能暴击
                skillLevel: skillLevel,
                quality: quality,
                projectileType: projectileType,
                attackDirection: 'horizontal'
            }));
        }, delay);
    }
}

// 创建水平飞行投射物
function createHorizontalProjectile(skill, finalDamage, critical, color, size, speed, skillLevel, quality, projectileType) {
    // 创建主投射物
    engine.addProjectile(new Projectile(player.x + player.facing * 30, player.y - 15, {
        vx: player.facing * speed,
        vy: 0,
        damage: finalDamage,
        color: color,
        size: size,
        owner: player,
        critical: critical,
        skillLevel: skillLevel,
        quality: quality,
        projectileType: projectileType,
        attackDirection: 'horizontal'
    }));
    
    // 高品质额外投射物
    if (quality === 'epic' || quality === 'legendary' || quality === 'mythic') {
        const extraCount = quality === 'mythic' ? 4 : quality === 'legendary' ? 2 : 1;
        for (let i = 0; i < extraCount; i++) {
            setTimeout(() => {
                const angleOffset = (Math.random() - 0.5) * 0.4;
                engine.addProjectile(new Projectile(player.x + player.facing * 30, player.y - 15 + (i - extraCount/2) * 15, {
                    vx: player.facing * speed * Math.cos(angleOffset),
                    vy: speed * Math.sin(angleOffset) * 0.3,
                    damage: finalDamage * 0.4,
                    color: color,
                    size: size * 0.7,
                    owner: player,
                    critical: false,
                    skillLevel: skillLevel,
                    quality: quality,
                    projectileType: projectileType
                }));
            }, i * 80);
        }
    }
}

// 创建天空光柱效果
function createSkyBeam(x, y, color, quality) {
    const beamDuration = 300;
    const beamWidth = quality === 'mythic' ? 60 : quality === 'legendary' ? 45 : 30;
    
    // 创建粒子预警
    for (let i = 0; i < 20; i++) {
        setTimeout(() => {
            engine.addParticle(new Particle(x + (Math.random() - 0.5) * beamWidth, y + 100, {
                vx: (Math.random() - 0.5) * 30,
                vy: -200 - Math.random() * 100,
                color: color,
                size: 3 + Math.random() * 4,
                life: 0.5,
                glow: true
            }));
        }, i * 15);
    }
    
    // 地面警示圈
    for (let i = 0; i < 10; i++) {
        engine.addParticle(new Particle(x + Math.cos(i * Math.PI / 5) * 30, y + 20, {
            vx: Math.cos(i * Math.PI / 5) * 20,
            vy: -5,
            color: color,
            size: 4,
            life: 0.4,
            glow: true
        }));
    }
}

// 根据技能名称获取特效类型
function getSkillEffectTypeByName(skillName) {
    if (skillName.includes('雷') || skillName.includes('电')) return 'thunder';
    if (skillName.includes('火') || skillName.includes('焰')) return 'fire';
    if (skillName.includes('冰') || skillName.includes('霜') || skillName.includes('寒')) return 'ice';
    if (skillName.includes('剑气') || skillName.includes('剑诀')) return 'sword_qi';
    if (skillName.includes('剑')) return 'slash';
    if (skillName.includes('治') || skillName.includes('疗')) return 'heal';
    return 'burst';
}

// 根据技能特性提供额外特效选项
function getEnhancedEffectExtras(skill, quality, skillLevel) {
    const highQuality = quality === 'epic' || quality === 'legendary' || quality === 'mythic';
    const swordSkill = skill.name.includes('剑');
    const fireSkill = skill.type === 'fire' || /[火焰炎燎焚]/.test(skill.name);
    const thunderSkill = skill.type === 'thunder' || /[雷电霆]/.test(skill.name);
    const auraSkill = highQuality || skill.type === 'aoe' || skill.type === 'buff' || skill.type === 'thunder' || skill.type === 'heal';
    const targetX = enemy ? enemy.x : (player ? player.x + player.facing * 120 : 0);
    const targetY = enemy ? enemy.y : (player ? player.y : 0);
    return {
        runeCircle: highQuality || thunderSkill || swordSkill,
        energyAura: auraSkill,
        swordOrbit: swordSkill,
        meteorRain: fireSkill ? quality : null,
        targetX,
        targetY
    };
}

// 处理AOE技能 - 根据技能名称智能选择特效
function handleAoeSkill(skill, finalDamage, critical, effectColor, effectType, effectIntensity, skillLevel, quality, extraEffects = {}) {
    // 根据技能名称获取更精确的特效类型和颜色
    const skillEffectInfo = getAoeSkillEffectInfo(skill.name);
    const actualEffectType = skillEffectInfo.effectType || effectType;
    const actualColor = skillEffectInfo.color || effectColor;
    
    // 根据技能类型决定特效位置
    if (skillEffectInfo.targetBased) {
        // 在敌人位置施放（如雷法从天而降）
        createTargetBasedAoeEffect(skill, actualColor, actualEffectType, effectIntensity, skillLevel, quality, extraEffects);
    } else {
        // 以玩家为中心扩散
        engine.createSkillEffect(player.x, player.y, actualColor, actualEffectType, {
            level: skillLevel,
            intensity: effectIntensity,
            quality: quality,
            ...extraEffects
        });
    }
    
    // 延迟伤害
    const range = (skill.range || 150) + skillLevel * 20 + (quality === 'mythic' ? 80 : quality === 'legendary' ? 50 : 0);
    if (enemy.getDistance(player) < range) {
        setTimeout(() => {
            const dmg = enemy.takeDamage(finalDamage);
            showDamageNumber(enemy.x, enemy.y - 50, dmg, critical ? 'critical' : 'enemy-damage');
            
            // 根据技能类型创建不同的打击特效
            createSkillHitEffect(enemy.x, enemy.y, actualColor, skill.name, quality, skillLevel);
            
            gameState.combo++;
            gameState.comboTimer = 2.5;
            updateComboCounter();
            
            // 高级技能额外打击特效
            if (skillLevel >= 3 || quality === 'epic' || quality === 'legendary' || quality === 'mythic') {
                engine.createSkillEffect(enemy.x, enemy.y, actualColor, 'spirit', {
                    level: skillLevel,
                    intensity: effectIntensity,
                    ...extraEffects
                });
            }
        }, 200);
    }
}

// 获取AOE技能特效信息
function getAoeSkillEffectInfo(skillName) {
    // 雷法 - 从天而降
    if (skillName.includes('雷') || skillName.includes('电') || skillName.includes('霹雳')) {
        return {
            effectType: 'thunder',
            color: '#8888ff',
            targetBased: true,
            fromSky: true
        };
    }
    
    // 火法 - 爆炸扩散
    if (skillName.includes('火') || skillName.includes('焰') || skillName.includes('焚')) {
        return {
            effectType: 'fire',
            color: '#ff4400',
            targetBased: false
        };
    }
    
    // 冰法 - 冰冻扩散
    if (skillName.includes('冰') || skillName.includes('霜') || skillName.includes('寒')) {
        return {
            effectType: 'ice',
            color: '#88ddff',
            targetBased: false
        };
    }
    
    // 剑气类
    if (skillName.includes('剑气') || skillName.includes('剑诀') || skillName.includes('剑阵')) {
        return {
            effectType: 'sword_qi',
            color: '#00e5ff',
            targetBased: false
        };
    }
    
    return {
        effectType: 'burst',
        color: '#ff00ff',
        targetBased: false
    };
}

// 创建目标位置的AOE特效（如雷击）
function createTargetBasedAoeEffect(skill, color, effectType, intensity, skillLevel, quality, extraEffects = {}) {
    const targetX = enemy.x;
    const targetY = enemy.y;
    
    if (effectType === 'thunder') {
        // 从天而降的雷电效果
        createThunderStrikeEffect(targetX, targetY, color, skillLevel, quality);
    } else {
        engine.createSkillEffect(targetX, targetY, color, effectType, {
            level: skillLevel,
            intensity: intensity,
            quality: quality,
            ...extraEffects
        });
    }
}

// 创建雷击特效
function createThunderStrikeEffect(x, y, color, skillLevel, quality) {
    const boltCount = quality === 'mythic' ? 5 : quality === 'legendary' ? 3 : quality === 'epic' ? 2 : 1;
    
    for (let b = 0; b < boltCount; b++) {
        setTimeout(() => {
            const offsetX = (b - boltCount / 2) * 30;
            
            // 闪电主体 - 从天而降
            for (let i = 0; i < 15; i++) {
                const progress = i / 15;
                const startY = y - 400;
                const currentY = startY + (y - startY) * progress;
                const wobble = (Math.random() - 0.5) * 40 * (1 - progress);
                
                engine.addParticle(new Particle(x + offsetX + wobble, currentY, {
                    vx: (Math.random() - 0.5) * 100,
                    vy: 50 + Math.random() * 100,
                    color: i % 3 === 0 ? '#ffffff' : color,
                    size: 4 + Math.random() * 6 - progress * 3,
                    life: 0.3 + Math.random() * 0.2,
                    glow: true
                }));
            }
            
            // 落点爆发
            for (let i = 0; i < 25; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 100 + Math.random() * 150;
                engine.addParticle(new Particle(x + offsetX, y, {
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 50,
                    color: Math.random() > 0.5 ? '#ffffff' : color,
                    size: 3 + Math.random() * 4,
                    life: 0.4 + Math.random() * 0.3,
                    glow: true,
                    gravity: 200
                }));
            }
            
            // 地面电弧
            for (let i = 0; i < 8; i++) {
                const angle = i * Math.PI / 4;
                const dist = 30 + Math.random() * 40;
                engine.addParticle(new Particle(x + offsetX + Math.cos(angle) * dist, y + 10, {
                    vx: Math.cos(angle) * 30,
                    vy: -20,
                    color: color,
                    size: 2 + Math.random() * 3,
                    life: 0.2,
                    glow: true
                }));
            }
        }, b * 80);
    }
    
    // 屏幕闪光
    createScreenFlash(color, 0.3);
}

// 根据技能名称创建打击特效
function createSkillHitEffect(x, y, color, skillName, quality, level) {
    const intensity = 1 + level * 0.2;
    const baseCount = 20 + level * 5;
    const count = quality === 'mythic' ? baseCount + 30 : quality === 'legendary' ? baseCount + 20 : quality === 'epic' ? baseCount + 10 : baseCount;
    
    // 根据技能类型创建不同的打击效果
    if (skillName.includes('雷') || skillName.includes('电')) {
        // 雷电打击 - 电弧扩散
        createThunderHitEffect(x, y, color, count);
    } else if (skillName.includes('火') || skillName.includes('焰')) {
        // 火焰打击 - 火花爆发
        createFireHitEffect(x, y, color, count);
    } else if (skillName.includes('冰') || skillName.includes('霜')) {
        // 冰霜打击 - 冰晶碎裂
        createIceHitEffect(x, y, color, count);
    } else if (skillName.includes('剑')) {
        // 剑气打击 - 剑光斩痕
        createSwordHitEffect(x, y, color, count);
    } else {
        // 默认打击效果
        engine.createParticleBurst(x, y, color, count);
    }
}

// 雷电打击特效
function createThunderHitEffect(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 80 + Math.random() * 120;
        engine.addParticle(new Particle(x, y, {
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: i % 4 === 0 ? '#ffffff' : color,
            size: 2 + Math.random() * 4,
            life: 0.3 + Math.random() * 0.2,
            glow: true
        }));
    }
    
    // 电弧
    for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI / 3;
        for (let j = 0; j < 5; j++) {
            const dist = 20 + j * 15;
            engine.addParticle(new Particle(x + Math.cos(angle) * dist + (Math.random() - 0.5) * 10, y + Math.sin(angle) * dist + (Math.random() - 0.5) * 10, {
                vx: Math.cos(angle) * 20,
                vy: Math.sin(angle) * 20,
                color: '#ffffff',
                size: 3,
                life: 0.15,
                glow: true
            }));
        }
    }
}

// 火焰打击特效
function createFireHitEffect(x, y, color, count) {
    const colors = ['#ffff00', '#ffaa00', '#ff6600', '#ff3300'];
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 60 + Math.random() * 100;
        engine.addParticle(new Particle(x, y, {
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 80, // 火焰向上
            color: colors[Math.floor(Math.random() * colors.length)],
            size: 3 + Math.random() * 5,
            life: 0.4 + Math.random() * 0.3,
            glow: true,
            gravity: -100 // 向上飘
        }));
    }
    
    // 火星
    for (let i = 0; i < 15; i++) {
        engine.addParticle(new Particle(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 40, {
            vx: (Math.random() - 0.5) * 60,
            vy: -100 - Math.random() * 80,
            color: '#ffff00',
            size: 2,
            life: 0.5 + Math.random() * 0.3,
            glow: true,
            gravity: 50
        }));
    }
}

// 冰霜打击特效
function createIceHitEffect(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 80;
        engine.addParticle(new Particle(x, y, {
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: i % 3 === 0 ? '#ffffff' : color,
            size: 2 + Math.random() * 4,
            life: 0.5 + Math.random() * 0.3,
            glow: true,
            gravity: 80
        }));
    }
    
    // 冰晶碎片
    for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const dist = 25;
        engine.addParticle(new Particle(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist, {
            vx: Math.cos(angle) * 40,
            vy: Math.sin(angle) * 40 + 20,
            color: '#ffffff',
            size: 5,
            life: 0.6,
            glow: true,
            gravity: 150
        }));
    }
}

// 剑气打击特效
function createSwordHitEffect(x, y, color, count) {
    // 剑光斩痕
    for (let i = 0; i < 3; i++) {
        const angle = -Math.PI / 4 + i * Math.PI / 4;
        for (let j = 0; j < 10; j++) {
            const dist = j * 8;
            engine.addParticle(new Particle(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist, {
                vx: Math.cos(angle + Math.PI / 2) * 30,
                vy: Math.sin(angle + Math.PI / 2) * 30,
                color: j % 2 === 0 ? '#ffffff' : color,
                size: 3 - j * 0.2,
                life: 0.3,
                glow: true
            }));
        }
    }
    
    // 碎片
    for (let i = 0; i < count / 2; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 80 + Math.random() * 60;
        engine.addParticle(new Particle(x, y, {
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: color,
            size: 2 + Math.random() * 2,
            life: 0.25,
            glow: true
        }));
    }
}

// 处理治疗技能
function handleHealSkill(skill, skillLevel, quality, extraEffects = {}) {
    const qualityMult = { 'common': 1.0, 'uncommon': 1.2, 'rare': 1.4, 'epic': 1.7, 'legendary': 2.0, 'mythic': 2.5 };
    const healMult = (1 + (skillLevel - 1) * 0.15) * (qualityMult[quality] || 1.0);
    const healAmount = Math.floor(player.maxHp * skill.damage * healMult);
    player.heal(healAmount);
    showDamageNumber(player.x, player.y - 60, '+' + healAmount, 'heal');
    
    const effectOptions = {
        level: skillLevel,
        quality: quality,
        ...extraEffects
    };
    effectOptions.energyAura = true;
    engine.createSkillEffect(player.x, player.y, '#00ff88', 'heal', effectOptions);
    
    // 高品质治疗有护盾效果动画
    if (quality === 'legendary' || quality === 'mythic') {
        createShieldEffect(player.x, player.y);
    }
}

// 根据品质获取技能特效颜色
function getSkillEffectColor(type, quality) {
    const baseColors = {
        'melee': '#00e5ff', 'ranged': '#ff6600', 'aoe': '#ff00ff',
        'heal': '#00ff88', 'buff': '#ffdd00', 'thunder': '#8888ff',
        'fire': '#ff4400', 'ice': '#88ddff'
    };
    
    const qualityTints = {
        'common': baseColors[type] || '#00ffff',
        'uncommon': baseColors[type] || '#00ffff',
        'rare': shiftColor(baseColors[type] || '#00ffff', 20),
        'epic': '#cc66ff',
        'legendary': '#ffaa00',
        'mythic': '#ff3366'
    };
    
    return qualityTints[quality] || baseColors[type] || '#00ffff';
}

// 颜色偏移
function shiftColor(hex, amount) {
    return hex; // 简单返回原色，可以扩展
}

// 获取高级特效类型
function getAdvancedEffectType(type, quality, level) {
    if (quality === 'mythic') return 'spirit';
    if (quality === 'legendary' && level >= 3) return 'spirit';
    
    const effectMap = {
        'melee': 'slash', 'ranged': 'sword_qi', 'aoe': 'burst',
        'thunder': 'thunder', 'fire': 'fire', 'ice': 'ice', 'heal': 'heal'
    };
    return effectMap[type] || 'burst';
}

// 创建打击特效
function createHitEffect(x, y, color, quality, level) {
    const intensity = 1 + level * 0.2;
    const count = 20 + level * 5 + (quality === 'mythic' ? 30 : quality === 'legendary' ? 20 : quality === 'epic' ? 10 : 0);
    
    engine.createParticleBurst(x, y, color, count);
    
    // 高品质额外冲击波
    if (quality === 'epic' || quality === 'legendary' || quality === 'mythic') {
        engine.addShockwave(x, y, color, 100 + level * 20);
        
        if (quality === 'legendary' || quality === 'mythic') {
            setTimeout(() => engine.addShockwave(x, y, '#ffffff', 80), 100);
        }
        
        if (quality === 'mythic') {
            setTimeout(() => engine.addShockwave(x, y, '#ff0066', 120), 200);
            // 神话品质裂地效果
            createGroundCrack(x, y, color);
        }
    }
}

// 屏幕震动
function createScreenShake(intensity) {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) return;
    
    let shakeTime = 0;
    const shakeDuration = 300;
    const shakeInterval = setInterval(() => {
        shakeTime += 16;
        if (shakeTime >= shakeDuration) {
            canvas.style.transform = '';
            clearInterval(shakeInterval);
            return;
        }
        
        const decay = 1 - shakeTime / shakeDuration;
        const dx = (Math.random() - 0.5) * intensity * decay;
        const dy = (Math.random() - 0.5) * intensity * decay;
        canvas.style.transform = `translate(${dx}px, ${dy}px)`;
    }, 16);
}

// 裂地效果
function createGroundCrack(x, y, color) {
    for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 / 8) * i;
        const length = 50 + Math.random() * 80;
        for (let j = 0; j < 5; j++) {
            const dist = (length / 5) * j;
            setTimeout(() => {
                engine.addParticle(new Particle(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist * 0.3, {
                    vx: (Math.random() - 0.5) * 30,
                    vy: -50 - Math.random() * 50,
                    color: j % 2 === 0 ? color : '#443322',
                    size: 4 + Math.random() * 4,
                    life: 0.5 + Math.random() * 0.3,
                    gravity: 200
                }));
            }, j * 30);
        }
    }
}

// 神话特效
function createMythicEffect(x, y, color) {
    // 创建光柱
    for (let i = 0; i < 30; i++) {
        setTimeout(() => {
            engine.addParticle(new Particle(x + (Math.random() - 0.5) * 60, y + 50, {
                vx: (Math.random() - 0.5) * 20,
                vy: -300 - Math.random() * 200,
                color: i % 3 === 0 ? color : i % 3 === 1 ? '#ffffff' : '#ffdd00',
                size: 3 + Math.random() * 4,
                life: 0.6 + Math.random() * 0.4,
                glow: true,
                trail: true
            }));
        }, i * 20);
    }
}

// 护盾效果
function createShieldEffect(x, y) {
    const shieldColor = '#00ffaa';
    for (let i = 0; i < 20; i++) {
        const angle = (Math.PI * 2 / 20) * i;
        engine.addParticle(new Particle(x + Math.cos(angle) * 40, y + Math.sin(angle) * 40 - 20, {
            vx: Math.cos(angle) * 10,
            vy: Math.sin(angle) * 10 - 30,
            color: shieldColor,
            size: 5 + Math.random() * 3,
            life: 1.0,
            glow: true
        }));
    }
    engine.addShockwave(x, y - 20, shieldColor, 80);
}

// 获取技能颜色
function getSkillColor(type) {
    const colors = {
        'melee': '#00e5ff',
        'ranged': '#ff6600',
        'aoe': '#ff00ff',
        'heal': '#00ff88',
        'buff': '#ffdd00',
        'thunder': '#8888ff',
        'fire': '#ff4400',
        'ice': '#88ddff'
    };
    return colors[type] || '#00ffff';
}

// 根据技能类型和等级获取特效类型
function getSkillEffectType(type, level) {
    if (level >= 4) {
        // 高级技能使用更华丽的特效
        if (type === 'aoe') return 'spirit';
    }
    
    const effectMap = {
        'melee': 'slash',
        'ranged': 'sword_qi',
        'aoe': 'burst',
        'thunder': 'thunder',
        'fire': 'fire',
        'ice': 'ice',
        'heal': 'heal'
    };
    return effectMap[type] || 'burst';
}

// 屏幕闪光效果
function createScreenFlash(color, intensity = 0.25) {
    const flash = document.createElement('div');
    flash.className = 'screen-flash';
    const alpha = Math.min(0.6, intensity);
    flash.style.background = `radial-gradient(circle, ${color}${Math.floor(alpha * 255).toString(16).padStart(2, '0')} 0%, transparent 70%)`;
    document.body.appendChild(flash);
    
    setTimeout(() => flash.classList.add('active'), 10);
    setTimeout(() => {
        flash.classList.remove('active');
        setTimeout(() => flash.remove(), 300);
    }, 100 + intensity * 200);
}

function generateSkillButtons(skills) {
    const container = document.getElementById('skillButtons');
    if (!container) return;
    
    // 清空容器
    container.innerHTML = '';
    
    // 创建攻击按钮
    const attackBtn = document.createElement('button');
    attackBtn.className = 'skill-btn attack-btn';
    attackBtn.id = 'btnAttack';
    attackBtn.dataset.skill = 'attack';
    attackBtn.innerHTML = `
        <div class="skill-icon-wrapper">
            <span class="skill-icon">⚔️</span>
        </div>
        <span class="skill-name">普攻</span>
    `;
    attackBtn.addEventListener('touchstart', (e) => { e.preventDefault(); doAttack(); });
    attackBtn.addEventListener('click', (e) => { e.preventDefault(); doAttack(); });
    container.appendChild(attackBtn);
    
    // 添加所有技能按钮（支持滚动）
    skills.forEach(skill => {
        const btn = document.createElement('button');
        const level = skill.level || 1;
        const quality = skill.quality || 'common';
        const mpCost = getSkillMpCost(skill);
        const isLowMp = player && player.mp < mpCost;
        
        btn.className = `skill-btn ${getSkillStyle(skill.type)} skill-level-${level} quality-${quality}`;
        btn.dataset.skill = skill.name;
        btn.dataset.mpCost = mpCost;
        
        btn.innerHTML = `
            <span class="skill-level-badge">${level}</span>
            <div class="skill-icon-wrapper">
                <span class="skill-icon">${getSkillIcon(skill.type, skill.name)}</span>
            </div>
            <span class="skill-name">${skill.name.length > 4 ? skill.name.slice(0, 3) + '…' : skill.name}</span>
            <span class="skill-cost ${isLowMp ? 'low-mp' : ''}">${mpCost}</span>
            <div class="skill-cooldown-overlay" id="cd-${skill.name.replace(/\s/g, '')}"></div>
        `;
        
        // 同时绑定触摸和点击事件
        btn.addEventListener('touchstart', (e) => { 
            e.preventDefault(); 
            useSkill(skill.name); 
        });
        btn.addEventListener('click', (e) => { 
            e.preventDefault(); 
            useSkill(skill.name); 
        });
        
        container.appendChild(btn);
    });
    
    console.log('技能按钮已生成:', skills.length, '个技能');
}

// 根据技能品质和等级计算消耗
function getSkillMpCost(skill) {
    const baseCost = skill.mp_cost || 10;
    const qualityMult = {
        'common': 1.0,
        'uncommon': 1.2,
        'rare': 1.5,
        'epic': 2.0,
        'legendary': 2.5,
        'mythic': 3.0
    };
    return Math.floor(baseCost * (qualityMult[skill.quality] || 1.0));
}

// 根据技能品质和等级计算伤害
function getSkillDamageMultiplier(skill) {
    const level = skill.level || 1;
    const qualityMult = {
        'common': 1.0,
        'uncommon': 1.3,
        'rare': 1.6,
        'epic': 2.0,
        'legendary': 2.5,
        'mythic': 3.5
    };
    const levelMult = 1 + (level - 1) * 0.25;
    return (qualityMult[skill.quality] || 1.0) * levelMult;
}

// 获取技能风格类名
function getSkillStyle(type) {
    const styles = {
        'melee': 'sword',
        'ranged': 'martial',
        'aoe': 'magic',
        'heal': 'heal',
        'buff': 'thunder',
        'thunder': 'thunder',
        'fire': 'magic',
        'ice': 'sword'
    };
    return styles[type] || 'sword';
}

function getSkillIcon(type, skillName = '') {
    // 根据技能名称匹配特定图标
    const nameIcons = {
        '剑': '🗡️', '刀': '⚔️', '拳': '👊', '掌': '🖐️',
        '雷': '⚡', '火': '🔥', '冰': '❄️', '寒': '❄️',
        '疗': '💚', '治': '💚', '回': '💖',
        '护': '🛡️', '盾': '🛡️', '防': '🛡️',
        '龙': '🐉', '虎': '🐯', '凤': '🦅',
        '天': '☀️', '地': '🌍', '神': '✨',
        '仙': '🌟', '魔': '👿', '灵': '💫',
        '步': '💨', '瞬': '⚡', '闪': '💫'
    };
    
    // 检查技能名称中的关键字
    for (const [key, icon] of Object.entries(nameIcons)) {
        if (skillName.includes(key)) {
            return icon;
        }
    }
    
    // 根据类型返回默认图标
    const typeIcons = {
        'melee': '⚔️',
        'ranged': '🏹',
        'aoe': '💥',
        'heal': '💚',
        'buff': '⬆️',
        'movement': '💨',
        'thunder': '⚡',
        'fire': '🔥',
        'ice': '❄️'
    };
    return typeIcons[type] || '✨';
}

// ==================== UI更新 ====================

function updatePlayerStatus() {
    if (!player || !gameState.character) return;
    
    const char = gameState.character;
    document.getElementById('playerName').textContent = char.name;
    
    const hpPercent = (player.hp / player.maxHp) * 100;
    const mpPercent = (player.mp / player.maxMp) * 100;
    
    document.getElementById('playerHpBar').style.width = hpPercent + '%';
    document.getElementById('playerMpBar').style.width = mpPercent + '%';
    document.getElementById('playerHpText').textContent = `${Math.floor(player.hp)}/${player.maxHp}`;
    document.getElementById('playerMpText').textContent = `${Math.floor(player.mp)}/${player.maxMp}`;
}

function updateEnemyStatus() {
    if (!enemy) return;
    
    const hpPercent = (enemy.hp / enemy.maxHp) * 100;
    document.getElementById('enemyHpBar').style.width = hpPercent + '%';
    document.getElementById('enemyHpText').textContent = `${Math.floor(enemy.hp)}/${enemy.maxHp}`;
}

function updateComboCounter() {
    const counter = document.getElementById('comboCounter');
    if (gameState.combo > 1) {
        counter.style.display = 'block';
        counter.querySelector('.combo-num').textContent = gameState.combo;
        counter.style.animation = 'none';
        counter.offsetHeight;
        counter.style.animation = 'comboPulse 0.3s ease';
    }
}

function updateSkillCooldowns() {
    if (!player) return;
    
    document.querySelectorAll('.skill-btn').forEach(btn => {
        const skillName = btn.dataset.skill;
        if (skillName === 'attack') return;
        
        const cd = player.skillCooldowns[skillName] || 0;
        const existingOverlay = btn.querySelector('.cooldown-overlay');
        
        if (cd > 0) {
            btn.classList.add('on-cooldown');
            if (!existingOverlay) {
                const overlay = document.createElement('div');
                overlay.className = 'cooldown-overlay';
                overlay.textContent = Math.ceil(cd);
                btn.appendChild(overlay);
            } else {
                existingOverlay.textContent = Math.ceil(cd);
            }
        } else {
            btn.classList.remove('on-cooldown');
            if (existingOverlay) existingOverlay.remove();
        }
    });
}

function showDamageNumber(x, y, damage, type) {
    const container = document.getElementById('damageNumbers');
    if (!container) return;
    
    const el = document.createElement('div');
    el.className = `damage-number ${type}`;
    el.textContent = typeof damage === 'number' ? Math.floor(damage) : damage;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    container.appendChild(el);
    
    setTimeout(() => el.remove(), 1000);
}

// ==================== 战斗结束 ====================

function endBattle(victory) {
    gameState.battleEnded = true;
    engine.stop();
    
    const resultEl = document.getElementById('battleResult');
    const titleEl = document.getElementById('resultTitle');
    const rewardsEl = document.getElementById('resultRewards');
    
    if (victory) {
        titleEl.textContent = '🎉 战斗胜利！';
        titleEl.className = 'victory';
        
        rewardsEl.innerHTML = `
            <div class="reward-item">
                <span class="label">⭐ 经验值</span>
                <span class="value">+${gameState.rewards.exp}</span>
            </div>
            <div class="reward-item">
                <span class="label">💎 灵石</span>
                <span class="value">+${gameState.rewards.stones}</span>
            </div>
            <div class="reward-item">
                <span class="label">🔥 最高连击</span>
                <span class="value">${gameState.combo}</span>
            </div>
            <div id="extraRewards"></div>
        `;
        
        // 保存结果并获取额外奖励
        saveCharacterState(true).then(() => {
            updateExtraRewards();
        });
    } else {
        titleEl.textContent = '💀 战斗失败';
        titleEl.className = 'defeat';
        rewardsEl.innerHTML = '<p style="color: #aaa; padding: 20px;">修行之路，难免坎坷，再接再厉！</p>';
        saveCharacterState(false);
    }
    
    resultEl.style.display = 'flex';
}

// 更新额外奖励显示
function updateExtraRewards() {
    const extraEl = document.getElementById('extraRewards');
    if (!extraEl) return;
    
    let html = '';
    
    // 显示装备掉落
    if (gameState.rewards.equipment) {
        const eq = gameState.rewards.equipment;
        html += `
            <div class="equipment-drop">
                <div class="equip-title">🎁 获得装备</div>
                <div class="equip-name quality-${eq.quality}">${eq.name}</div>
                <div class="equip-stats">
                    ${eq.attack_bonus > 0 ? `攻击+${eq.attack_bonus} ` : ''}
                    ${eq.defense_bonus > 0 ? `防御+${eq.defense_bonus} ` : ''}
                    ${eq.hp_bonus > 0 ? `生命+${eq.hp_bonus} ` : ''}
                    ${eq.mp_bonus > 0 ? `灵力+${eq.mp_bonus}` : ''}
                </div>
            </div>
        `;
    }
    
    // 显示技能提升
    if (gameState.rewards.skillUp) {
        html += `
            <div class="reward-item" style="animation-delay: 0.5s;">
                <span class="label">🎯 技能提升</span>
                <span class="value skill">${gameState.rewards.skillUp.name} Lv.${gameState.rewards.skillUp.level}</span>
            </div>
        `;
    }
    
    extraEl.innerHTML = html;
}

async function saveCharacterState(victory) {
    try {
        const data = {
            current_hp: Math.max(1, Math.floor(player.hp)),
            current_mp: Math.floor(player.mp)
        };
        
        if (victory) {
            data.exp = gameState.character.exp + gameState.rewards.exp;
            data.spirit_stones = gameState.character.spirit_stones + gameState.rewards.stones;
            data.battles_won = gameState.character.battles_won + 1;
            
            // 先保存角色状态
            await api.post('/api/character/save', data);
            
            // 然后检查战斗奖励（装备掉落等）
            try {
                const rewardsResponse = await api.post('/api/battle/rewards', {
                    monster_level: monster.level || gameState.character.realm_level,
                    monster_type: monster.type || 'normal'
                });
                
                if (rewardsResponse.success && rewardsResponse.rewards) {
                    if (rewardsResponse.rewards.equipment) {
                        const eq = rewardsResponse.rewards.equipment;
                        gameState.rewards.equipment = eq;
                        // 通知会在结果界面显示
                    }
                    if (rewardsResponse.rewards.skill_proficiency) {
                        const sp = rewardsResponse.rewards.skill_proficiency;
                        gameState.rewards.skillUp = {
                            name: sp.skill_name,
                            level: sp.new_level
                        };
                    }
                }
            } catch (e) {
                console.error('获取战斗奖励失败:', e);
            }
        } else {
            data.battles_lost = gameState.character.battles_lost + 1;
            await api.post('/api/character/save', data);
        }
    } catch (error) {
        console.error('保存状态失败:', error);
    }
}

// 显示掉落通知
function showDropNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'drop-notification';
    notification.innerHTML = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 500);
    }, 3000);
}

function togglePause() {
    gameState.isPaused = !gameState.isPaused;
    document.getElementById('pauseMenu').style.display = gameState.isPaused ? 'flex' : 'none';
}

function retreat() {
    saveCharacterState(false);
    window.location.href = '/game';
}

function continueBattle() {
    window.location.href = '/game';
}
