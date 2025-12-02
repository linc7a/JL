/**
 * 剑来·修仙录 - 游戏主逻辑
 */

// 全局游戏状态
let gameState = {
    character: null,
    equipment: [],
    skills: [],
    realms: {},
    currentTab: 'main',
    cooldowns: {
        cultivate: 0,
        meditate: 0,
        adventure: 0,
    }
};

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
    await loadCharacter();
    await loadRealms();
    initNavigation();
    initMenu();
    startCooldownTimer();
});

// 加载角色信息
async function loadCharacter() {
    try {
        const response = await api.get('/api/character');
        if (response.success) {
            gameState.character = response.character;
            updateUI();
        } else {
            window.location.href = '/create-character';
        }
    } catch (error) {
        console.error('加载角色失败:', error);
    }
}

// 加载境界信息
async function loadRealms() {
    try {
        const response = await api.get('/api/realms');
        if (response.success) {
            gameState.realms = response.realms;
            updateRealmsPanel();
        }
    } catch (error) {
        console.error('加载境界信息失败:', error);
    }
}

// 更新UI
function updateUI() {
    const char = gameState.character;
    if (!char) return;
    
    // 更新顶部信息
    document.getElementById('charName').textContent = char.name;
    document.getElementById('charRealm').textContent = char.realm_title;
    document.getElementById('charSect').textContent = char.sect;
    
    // 更新状态条
    updateStatusBar('hp', char.hp, char.max_hp);
    updateStatusBar('mp', char.mp, char.max_mp);
    updateStatusBar('exp', char.exp, char.exp_required);
    
    // 更新属性面板
    document.getElementById('statAttack').textContent = char.attack;
    document.getElementById('statDefense').textContent = char.defense;
    document.getElementById('statSpirit').textContent = char.spirit;
    document.getElementById('statLuck').textContent = char.luck;
    document.getElementById('statStones').textContent = formatNumber(char.spirit_stones);
    document.getElementById('statBattles').textContent = `${char.battles_won}胜/${char.battles_lost}负`;
    
    // 更新突破按钮状态
    const breakthroughBtn = document.getElementById('btnBreakthrough');
    if (char.can_breakthrough) {
        breakthroughBtn.classList.add('pulse');
    } else {
        breakthroughBtn.classList.remove('pulse');
    }
}

// 更新状态条
function updateStatusBar(type, current, max) {
    const percentage = Math.min(100, (current / max) * 100);
    document.getElementById(`${type}Bar`).style.width = `${percentage}%`;
    
    const labels = {
        hp: 'HP',
        mp: '灵力',
        exp: '经验'
    };
    
    document.getElementById(`${type}Text`).textContent = 
        `${labels[type]}: ${formatNumber(current)}/${formatNumber(max)}`;
}

// 显示游戏消息
function showGameMessage(message, isHtml = false) {
    const contentEl = document.getElementById('messageContent');
    if (isHtml) {
        contentEl.innerHTML = message;
    } else {
        contentEl.textContent = message;
    }
    
    // 添加动画效果
    const areaEl = document.getElementById('messageArea');
    areaEl.classList.add('flash');
    setTimeout(() => areaEl.classList.remove('flash'), 300);
}

// 修炼
async function cultivate() {
    const btn = document.getElementById('btnCultivate');
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    
    try {
        const response = await api.post('/api/game/cultivate');
        console.log('修炼响应:', response);
        
        if (response && response.success) {
            gameState.character = response.character;
            updateCooldowns();
            updateUI();
            
            let message = response.message || '修炼完成';
            if (response.enlightenment) {
                message = `<span class="highlight">✨ ${message}</span>`;
            }
            if (response.skill_upgraded) {
                message += `<br><span class="skill-up">🎯 ${response.skill_upgraded.name} 提升到 ${response.skill_upgraded.level} 级！</span>`;
            }
            showGameMessage(message, true);
        } else {
            showGameMessage(response?.message || '修炼失败');
            if (response?.cooldown) {
                gameState.cooldowns.cultivate = response.cooldown;
            }
        }
    } catch (error) {
        console.error('修炼错误:', error);
        showGameMessage('网络错误，请稍后重试');
    }
    
    setTimeout(() => btn.disabled = false, 500);
}

// 闭关
async function meditate() {
    const btn = document.getElementById('btnMeditate');
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    
    try {
        const response = await api.post('/api/game/meditate');
        console.log('闭关响应:', response);
        
        if (response && response.success) {
            gameState.character = response.character;
            updateCooldowns();
            updateUI();
            
            let message = response.message || '闭关结束';
            if (response.enlightenment) {
                message = `<span class="highlight">🌟 ${message}</span>`;
            }
            if (response.skill_upgraded) {
                message += `<br><span class="skill-up">🎯 领悟 ${response.skill_upgraded.name} 第${response.skill_upgraded.level}层！</span>`;
            }
            showGameMessage(message, true);
        } else {
            showGameMessage(response?.message || '闭关失败');
            if (response?.cooldown) {
                gameState.cooldowns.meditate = response.cooldown;
            }
        }
    } catch (error) {
        console.error('闭关错误:', error);
        showGameMessage('网络错误，请稍后重试');
    }
    
    setTimeout(() => btn.disabled = false, 500);
}

// 历练
async function adventure() {
    const btn = document.getElementById('btnAdventure');
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    
    try {
        const response = await api.post('/api/game/adventure');
        console.log('历练响应:', response);
        
        if (response && response.success) {
            gameState.character = response.character;
            updateCooldowns();
            updateUI();
            
            let message = response.message || '历练结束';
            
            // 根据事件类型添加样式
            const results = response.results || {};
            if (results.skill_learned) {
                message = `<span class="highlight">${message}</span>`;
            } else if (results.equipment_found) {
                message = `<span class="equipment-found">${message}</span>`;
            } else if (results.hp_lost > 0) {
                message = `<span class="danger">${message}</span>`;
            }
            
            showGameMessage(message, true);
            
            // 如果获得了装备，刷新装备列表
            if (results.equipment_found && gameState.currentTab === 'equipment') {
                loadEquipment();
            }
        } else {
            showGameMessage(response?.message || '历练失败');
            if (response?.cooldown) {
                gameState.cooldowns.adventure = response.cooldown;
            }
        }
    } catch (error) {
        console.error('历练错误:', error);
        showGameMessage('网络错误，请稍后重试');
    }
    
    setTimeout(() => btn.disabled = false, 500);
}

// 从角色数据更新冷却
function updateCooldowns() {
    const char = gameState.character;
    if (char && char.cooldowns) {
        gameState.cooldowns.cultivate = char.cooldowns.cultivate || 0;
        gameState.cooldowns.meditate = char.cooldowns.meditate || 0;
        gameState.cooldowns.adventure = char.cooldowns.adventure || 0;
    }
}

// 突破
async function breakthrough() {
    if (!gameState.character.can_breakthrough) {
        showGameMessage('经验不足或已达最高境界，无法突破');
        return;
    }
    
    const btn = document.getElementById('btnBreakthrough');
    btn.disabled = true;
    
    try {
        const response = await api.post('/api/game/breakthrough');
        
        if (response.success) {
            gameState.character = response.character;
            updateUI();
            updateRealmsPanel();
            
            let message = response.message;
            if (response.new_skills && response.new_skills.length > 0) {
                message += `<br>领悟新技能：${response.new_skills.join('、')}`;
            }
            showGameMessage(message, true);
            
            // 刷新技能列表
            if (gameState.currentTab === 'skills') {
                loadSkills();
            }
        } else {
            showGameMessage(response.message);
        }
    } catch (error) {
        showGameMessage('网络错误，请稍后重试');
    }
    
    setTimeout(() => btn.disabled = false, 500);
}

// 探索
async function explore() {
    const btn = document.getElementById('btnExplore');
    btn.disabled = true;
    
    try {
        const response = await api.post('/api/game/explore');
        
        if (response.success) {
            gameState.character = response.character;
            updateUI();
            
            if (response.event_type === 'battle') {
                showBattleLog(response.battle_log, response.victory);
            } else if (response.event_type === 'equipment') {
                showGameMessage(`🎁 ${response.message}`, true);
                // 刷新装备列表
                if (gameState.currentTab === 'equipment') {
                    loadEquipment();
                }
            } else {
                showGameMessage(response.message);
            }
        } else {
            showGameMessage(response.message);
            if (response.cooldown) {
                gameState.cooldowns.explore = response.cooldown;
            }
        }
    } catch (error) {
        showGameMessage('网络错误，请稍后重试');
    }
    
    setTimeout(() => btn.disabled = false, 500);
}

// 休息
async function rest() {
    const btn = document.getElementById('btnRest');
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    
    try {
        const response = await api.post('/api/game/rest');
        console.log('休息响应:', response);
        
        if (response && response.success) {
            gameState.character = response.character;
            updateUI();
            showGameMessage('💤 ' + (response.message || '休息完成'));
        } else {
            showGameMessage(response?.message || '休息失败');
        }
    } catch (error) {
        console.error('休息错误:', error);
        showGameMessage('网络错误，请稍后重试');
    }
    
    setTimeout(() => btn.disabled = false, 500);
}

// 显示战斗日志
function showBattleLog(logs, victory) {
    const logEl = document.getElementById('battleLog');
    const contentEl = document.getElementById('battleLogContent');
    
    contentEl.innerHTML = logs.map(log => {
        if (log.startsWith('⚔️') || log.startsWith('🎉') || log.startsWith('💀')) {
            return `<div style="color: var(--accent-color); font-weight: 600;">${log}</div>`;
        }
        return `<div>${log}</div>`;
    }).join('');
    
    logEl.style.display = 'block';
    document.getElementById('messageArea').style.display = 'none';
}

// 关闭战斗日志
function closeBattleLog() {
    document.getElementById('battleLog').style.display = 'none';
    document.getElementById('messageArea').style.display = 'block';
}

// 初始化导航
function initNavigation() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    
    // 装备类型筛选
    document.querySelectorAll('.eq-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.eq-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            filterEquipment(tab.dataset.type);
        });
    });
}

// 切换Tab
function switchTab(tab) {
    gameState.currentTab = tab;
    
    // 更新导航按钮状态
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    
    // 隐藏所有面板
    document.querySelectorAll('.tab-panel').forEach(panel => {
        panel.style.display = 'none';
    });
    
    // 显示主界面元素
    const mainElements = ['messageArea', 'statsPanel', 'actionBar'];
    mainElements.forEach(id => {
        document.getElementById(id).style.display = tab === 'main' ? '' : 'none';
    });
    
    // 显示对应面板
    if (tab !== 'main') {
        document.getElementById(`${tab}Panel`).style.display = 'block';
        
        if (tab === 'equipment') {
            loadEquipment();
        } else if (tab === 'skills') {
            loadSkills();
        } else if (tab === 'info') {
            updateRealmsPanel();
        }
    }
}

// 加载装备
async function loadEquipment() {
    try {
        const response = await api.get('/api/equipment');
        if (response.success) {
            gameState.equipment = response.equipment;
            renderEquipment();
        }
    } catch (error) {
        console.error('加载装备失败:', error);
    }
}

// 渲染装备列表
function renderEquipment(filterType = 'all') {
    const listEl = document.getElementById('equipmentList');
    let equipment = gameState.equipment;
    
    if (filterType !== 'all') {
        equipment = equipment.filter(e => e.type === filterType);
    }
    
    if (equipment.length === 0) {
        listEl.innerHTML = '<p class="empty-text">暂无装备</p>';
        return;
    }
    
    listEl.innerHTML = equipment.map(eq => {
        const stats = [];
        if (eq.attack_bonus) stats.push(`攻击+${eq.attack_bonus}`);
        if (eq.defense_bonus) stats.push(`防御+${eq.defense_bonus}`);
        if (eq.max_hp_bonus) stats.push(`生命+${eq.max_hp_bonus}`);
        if (eq.max_mp_bonus) stats.push(`灵力+${eq.max_mp_bonus}`);
        if (eq.spirit_bonus) stats.push(`神识+${eq.spirit_bonus}`);
        if (eq.luck_bonus) stats.push(`气运+${eq.luck_bonus}`);
        
        return `
            <div class="equipment-item ${eq.is_equipped ? 'equipped' : ''}">
                <div class="equip-icon">${getTypeIcon(eq.type)}</div>
                <div class="equip-info">
                    <div class="equip-name quality-${eq.quality}">${eq.name}</div>
                    <div class="equip-stats">${stats.join(' | ')}</div>
                </div>
                <div class="equip-actions">
                    ${eq.is_equipped 
                        ? `<button class="equip-btn unequip" onclick="unequipItem(${eq.id})">卸下</button>`
                        : `<button class="equip-btn equip" onclick="equipItem(${eq.id})">装备</button>`
                    }
                    ${!eq.is_equipped 
                        ? `<button class="equip-btn sell" onclick="sellEquipment(${eq.id})">出售</button>`
                        : ''
                    }
                </div>
            </div>
        `;
    }).join('');
}

// 筛选装备
function filterEquipment(type) {
    renderEquipment(type);
}

// 装备物品
async function equipItem(id) {
    try {
        const response = await api.post(`/api/equipment/equip/${id}`);
        if (response.success) {
            gameState.character = response.character;
            updateUI();
            loadEquipment();
        }
        showGameMessage(response.message);
    } catch (error) {
        showGameMessage('操作失败');
    }
}

// 卸下装备
async function unequipItem(id) {
    try {
        const response = await api.post(`/api/equipment/unequip/${id}`);
        if (response.success) {
            gameState.character = response.character;
            updateUI();
            loadEquipment();
        }
        showGameMessage(response.message);
    } catch (error) {
        showGameMessage('操作失败');
    }
}

// 出售装备
async function sellEquipment(id) {
    if (!confirm('确定要出售这件装备吗？')) return;
    
    try {
        const response = await api.post(`/api/equipment/sell/${id}`);
        if (response.success) {
            gameState.character = response.character;
            updateUI();
            loadEquipment();
        }
        showGameMessage(response.message);
    } catch (error) {
        showGameMessage('操作失败');
    }
}

// 加载技能
async function loadSkills() {
    try {
        const response = await api.get('/api/skills');
        if (response.success) {
            gameState.skills = response.skills;
            renderSkills();
        }
    } catch (error) {
        console.error('加载技能失败:', error);
    }
}

// 渲染技能列表
function renderSkills() {
    const listEl = document.getElementById('skillsList');
    
    if (gameState.skills.length === 0) {
        listEl.innerHTML = '<p class="empty-text">暂无技能，通过修炼或历练获得</p>';
        return;
    }
    
    // 技能升级所需熟练度
    const profReq = {1: 0, 2: 50, 3: 150, 4: 400, 5: 1000};
    
    listEl.innerHTML = gameState.skills.map(skill => {
        const typeLabels = {
            'melee': '近战',
            'ranged': '远程',
            'aoe': '范围',
            'heal': '治疗',
            'buff': '增益',
            'attack': '攻击',
            'defense': '防御'
        };
        
        const level = skill.level || 1;
        const proficiency = skill.proficiency || 0;
        const nextLevelReq = profReq[level + 1] || profReq[5];
        const currentLevelReq = profReq[level] || 0;
        const progress = level >= 5 ? 100 : 
            ((proficiency - currentLevelReq) / (nextLevelReq - currentLevelReq) * 100);
        
        // 伤害倍率 
        const damageMult = skill.damage_mult || 1.0;
        const damagePercent = Math.round((skill.damage || 1) * damageMult * 100);
        
        return `
            <div class="skill-item">
                <div class="skill-header">
                    <span class="skill-name">${skill.name}</span>
                    <span class="skill-level skill-level-${level}">Lv.${level}</span>
                </div>
                <div class="skill-desc">${skill.description}</div>
                <div class="skill-stats">
                    <span>🗡️ ${typeLabels[skill.type] || skill.type}</span>
                    <span>💠 ${skill.mp_cost}灵力</span>
                    <span>⚔️ ${damagePercent}%伤害</span>
                </div>
                ${level < 5 ? `
                <div class="skill-proficiency">
                    <div class="skill-proficiency-bar">
                        <div class="skill-proficiency-fill" style="width: ${progress}%"></div>
                    </div>
                    <div class="skill-proficiency-text">${proficiency}/${nextLevelReq}</div>
                </div>
                ` : `<div class="skill-proficiency-text" style="color: #ffd700; margin-top: 8px;">✨ 已满级</div>`}
            </div>
        `;
    }).join('');
}

// 更新境界面板
function updateRealmsPanel() {
    const listEl = document.getElementById('realmsList');
    const currentLevel = gameState.character?.realm_level || 1;
    
    const realms = Object.entries(gameState.realms).map(([level, info]) => {
        const lvl = parseInt(level);
        let statusClass = '';
        if (lvl === currentLevel) {
            statusClass = 'current';
        } else if (lvl < currentLevel) {
            statusClass = 'achieved';
        }
        
        return `
            <div class="realm-item ${statusClass}">
                <div class="realm-level">${lvl}</div>
                <div class="realm-info">
                    <div class="realm-name">${info.title}</div>
                    <div class="realm-exp">需要经验: ${formatNumber(info.exp_required)}</div>
                </div>
            </div>
        `;
    });
    
    listEl.innerHTML = realms.join('');
}

// 初始化菜单
function initMenu() {
    document.getElementById('menuBtn').addEventListener('click', () => {
        document.getElementById('menuOverlay').style.display = 'flex';
    });
}

// 关闭菜单
function closeMenu() {
    document.getElementById('menuOverlay').style.display = 'none';
}

// 退出登录
async function logout() {
    try {
        await api.post('/api/logout');
        window.location.href = '/';
    } catch (error) {
        console.error('登出失败:', error);
    }
}

// 冷却计时器
function startCooldownTimer() {
    // 初始加载时同步冷却
    updateCooldowns();
    
    setInterval(() => {
        Object.keys(gameState.cooldowns).forEach(key => {
            if (gameState.cooldowns[key] > 0) {
                gameState.cooldowns[key]--;
            }
        });
        updateCooldownUI();
    }, 1000);
}

// 更新冷却UI
function updateCooldownUI() {
    // 修炼冷却
    const cultivateCd = document.getElementById('cultivateCd');
    const btnCultivate = document.getElementById('btnCultivate');
    if (cultivateCd && btnCultivate) {
        if (gameState.cooldowns.cultivate > 0) {
            cultivateCd.textContent = `${Math.ceil(gameState.cooldowns.cultivate)}s`;
            btnCultivate.classList.add('on-cooldown');
        } else {
            cultivateCd.textContent = '';
            btnCultivate.classList.remove('on-cooldown');
        }
    }
    
    // 闭关冷却
    const meditateCd = document.getElementById('meditateCd');
    const btnMeditate = document.getElementById('btnMeditate');
    if (meditateCd && btnMeditate) {
        if (gameState.cooldowns.meditate > 0) {
            meditateCd.textContent = `${Math.ceil(gameState.cooldowns.meditate)}s`;
            btnMeditate.classList.add('on-cooldown');
        } else {
            meditateCd.textContent = '';
            btnMeditate.classList.remove('on-cooldown');
        }
    }
    
    // 历练冷却
    const adventureCd = document.getElementById('adventureCd');
    const btnAdventure = document.getElementById('btnAdventure');
    if (adventureCd && btnAdventure) {
        if (gameState.cooldowns.adventure > 0) {
            adventureCd.textContent = `${Math.ceil(gameState.cooldowns.adventure)}s`;
            btnAdventure.classList.add('on-cooldown');
        } else {
            adventureCd.textContent = '';
            btnAdventure.classList.remove('on-cooldown');
        }
    }
}

// 添加CSS动画类
const style = document.createElement('style');
style.textContent = `
    .flash {
        animation: flashAnim 0.3s ease;
    }
    @keyframes flashAnim {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.6; }
    }
    .pulse {
        animation: pulseAnim 1.5s ease-in-out infinite;
    }
    @keyframes pulseAnim {
        0%, 100% { box-shadow: 0 0 0 0 rgba(155, 89, 182, 0.7); }
        50% { box-shadow: 0 0 0 10px rgba(155, 89, 182, 0); }
    }
`;
document.head.appendChild(style);

// ============ 战斗系统 ============

// 战斗区域数据
const battleAreas = [
    { id: 'forest', name: '青木林', minLevel: 1, maxLevel: 3, monsters: ['妖狐', '蛇妖'], desc: '适合初入修行的弟子' },
    { id: 'mountain', name: '落云峰', minLevel: 3, maxLevel: 6, monsters: ['山魈', '岩甲兽'], desc: '云雾缭绕的险峻山峰' },
    { id: 'swamp', name: '毒沼地', minLevel: 5, maxLevel: 8, monsters: ['毒蛙王', '沼泽蛟'], desc: '瘴气弥漫的危险区域' },
    { id: 'ruins', name: '上古遗迹', minLevel: 7, maxLevel: 10, monsters: ['傀儡', '怨灵'], desc: '封印着上古妖物的遗迹' },
    { id: 'abyss', name: '万妖深渊', minLevel: 9, maxLevel: 12, monsters: ['妖王', '魔龙'], desc: '传说中妖族的圣地' },
    { id: 'heaven', name: '仙魔战场', minLevel: 11, maxLevel: 15, monsters: ['堕仙', '天魔'], desc: '上古仙魔大战的遗址' }
];

// 打开战斗选择
function enterBattle() {
    const overlay = document.getElementById('battleSelectOverlay');
    const areasEl = document.getElementById('battleAreas');
    const currentLevel = gameState.character?.realm_level || 1;
    
    areasEl.innerHTML = battleAreas.map(area => {
        const isUnlocked = currentLevel >= area.minLevel;
        const difficulty = getDifficultyLabel(currentLevel, area);
        
        return `
            <div class="battle-area-card ${isUnlocked ? '' : 'locked'}" 
                 ${isUnlocked ? `onclick="startBattle('${area.id}')"` : ''}>
                <div class="area-header">
                    <span class="area-name">${area.name}</span>
                    <span class="area-level">Lv.${area.minLevel}-${area.maxLevel}</span>
                </div>
                <div class="area-desc">${area.desc}</div>
                <div class="area-monsters">怪物: ${area.monsters.join('、')}</div>
                ${isUnlocked 
                    ? `<div class="area-difficulty ${difficulty.class}">${difficulty.text}</div>` 
                    : `<div class="area-locked">需要境界 Lv.${area.minLevel}</div>`
                }
            </div>
        `;
    }).join('');
    
    overlay.style.display = 'flex';
}

// 获取难度标签
function getDifficultyLabel(playerLevel, area) {
    const avgLevel = (area.minLevel + area.maxLevel) / 2;
    const diff = avgLevel - playerLevel;
    
    if (diff >= 3) return { text: '危险', class: 'danger' };
    if (diff >= 1) return { text: '困难', class: 'hard' };
    if (diff >= -1) return { text: '普通', class: 'normal' };
    return { text: '简单', class: 'easy' };
}

// 关闭战斗选择
function closeBattleSelect() {
    document.getElementById('battleSelectOverlay').style.display = 'none';
}

// 开始战斗
function startBattle(areaId) {
    // 保存当前角色信息到sessionStorage
    sessionStorage.setItem('battleCharacter', JSON.stringify(gameState.character));
    sessionStorage.setItem('battleArea', areaId);
    
    // 跳转到战斗页面
    window.location.href = `/battle?area=${areaId}`;
}

// 探索（保留兼容）
async function explore() {
    // 直接打开战斗选择
    enterBattle();
}
