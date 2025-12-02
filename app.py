"""
剑来修仙游戏 - Flask主应用
"""
from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from functools import wraps
from config import config
from models import (db, User, Character, Equipment, CULTIVATION_REALMS, MARTIAL_REALMS, 
                    SECTS, SKILLS, ADVENTURE_EVENTS, EQUIPMENT_TEMPLATES, QUALITY_MULT, 
                    QUALITY_DROP_RATE, QUALITY_COLORS, SKILL_LEVEL_BONUS, init_db)
from datetime import datetime
import os
import random

def create_app(config_name='default'):
    """应用工厂函数"""
    app = Flask(__name__)
    app.config.from_object(config[config_name])
    init_db(app)
    return app

app = create_app(os.environ.get('FLASK_CONFIG', 'development'))

# ==================== 辅助函数 ====================

def login_required(f):
    """登录验证装饰器"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'user_id' not in session:
            if request.is_json:
                return jsonify({'success': False, 'message': '请先登录'}), 401
            return redirect(url_for('login_page'))
        # 检查用户是否存在
        user = User.query.get(session['user_id'])
        if not user:
            session.pop('user_id', None)
            if request.is_json:
                return jsonify({'success': False, 'message': '会话已过期，请重新登录'}), 401
            return redirect(url_for('login_page'))
        return f(*args, **kwargs)
    return decorated_function

def get_current_user():
    if 'user_id' in session:
        return User.query.get(session['user_id'])
    return None

def get_current_character():
    user = get_current_user()
    if user:
        return user.character
    return None

# ==================== 页面路由 ====================

@app.route('/')
def index():
    user = get_current_user()
    if user and user.character:
        return redirect(url_for('game_page'))
    return render_template('index.html')

@app.route('/login')
def login_page():
    return render_template('login.html')

@app.route('/register')
def register_page():
    return render_template('register.html')

@app.route('/create-character')
@login_required
def create_character_page():
    user = get_current_user()
    if user.character:
        return redirect(url_for('game_page'))
    return render_template('create_character.html', sects=SECTS)

@app.route('/game')
@login_required
def game_page():
    character = get_current_character()
    if not character:
        return redirect(url_for('create_character_page'))
    return render_template('game.html')

@app.route('/battle')
@login_required
def battle_page():
    """战斗页面"""
    character = get_current_character()
    if not character:
        return redirect(url_for('create_character_page'))
    return render_template('battle.html')

# ==================== API路由 ====================

@app.route('/api/register', methods=['POST'])
def api_register():
    data = request.get_json()
    username = data.get('username', '').strip()
    password = data.get('password', '')
    
    if not username or not password:
        return jsonify({'success': False, 'message': '用户名和密码不能为空'})
    
    if len(username) < 2 or len(username) > 20:
        return jsonify({'success': False, 'message': '用户名长度需在2-20字符之间'})
    
    if len(password) < 4:
        return jsonify({'success': False, 'message': '密码长度至少4位'})
    
    if User.query.filter_by(username=username).first():
        return jsonify({'success': False, 'message': '用户名已存在'})
    
    user = User(username=username)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    
    session['user_id'] = user.id
    
    return jsonify({
        'success': True, 
        'message': '注册成功',
        'user': user.to_dict()
    })

@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.get_json()
    username = data.get('username', '').strip()
    password = data.get('password', '')
    
    user = User.query.filter_by(username=username).first()
    
    if not user or not user.check_password(password):
        return jsonify({'success': False, 'message': '用户名或密码错误'})
    
    session['user_id'] = user.id
    
    return jsonify({
        'success': True,
        'message': '登录成功',
        'user': user.to_dict(),
        'has_character': user.character is not None
    })

@app.route('/api/logout', methods=['POST'])
def api_logout():
    session.clear()
    return jsonify({'success': True, 'message': '已登出'})

@app.route('/api/character/create', methods=['POST'])
@login_required
def api_create_character():
    user = get_current_user()
    
    if user.character:
        return jsonify({'success': False, 'message': '已经有角色了'})
    
    data = request.get_json()
    name = data.get('name', '').strip()
    sect = data.get('sect', '散修')
    path = data.get('path', 'cultivation')  # cultivation 或 martial
    
    if not name or len(name) < 1 or len(name) > 12:
        return jsonify({'success': False, 'message': '角色名需在1-12字符之间'})
    
    if sect not in SECTS:
        sect = '散修'
    
    if path not in ['cultivation', 'martial']:
        path = 'cultivation'
    
    character = Character(
        user_id=user.id,
        name=name,
        sect=sect,
        path=path,
        current_hp=120,
        current_mp=56
    )
    db.session.add(character)
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': f'角色 {name} 创建成功！',
        'character': character.to_dict()
    })

@app.route('/api/character', methods=['GET'])
@login_required
def api_get_character():
    character = get_current_character()
    
    if not character:
        return jsonify({'success': False, 'message': '请先创建角色'})
    
    return jsonify({
        'success': True,
        'character': character.to_dict()
    })

@app.route('/api/character/save', methods=['POST'])
@login_required
def api_save_character():
    """保存角色战斗后状态"""
    character = get_current_character()
    if not character:
        return jsonify({'success': False, 'message': '请先创建角色'})
    
    data = request.get_json()
    
    if 'current_hp' in data:
        stats = character.calculate_stats()
        character.current_hp = min(max(0, data['current_hp']), stats['max_hp'])
    if 'current_mp' in data:
        stats = character.calculate_stats()
        character.current_mp = min(max(0, data['current_mp']), stats['max_mp'])
    if 'exp' in data:
        character.exp = max(0, data['exp'])
    if 'spirit_stones' in data:
        character.spirit_stones = max(0, data['spirit_stones'])
    if 'battles_won' in data:
        character.battles_won = data['battles_won']
    if 'battles_lost' in data:
        character.battles_lost = data['battles_lost']
    
    db.session.commit()
    
    return jsonify({
        'success': True,
        'character': character.to_dict()
    })

@app.route('/api/battle/rewards', methods=['POST'])
@login_required
def api_battle_rewards():
    """战斗胜利后的额外奖励（装备掉落等）"""
    character = get_current_character()
    if not character:
        return jsonify({'success': False, 'message': '请先创建角色'})
    
    data = request.get_json() or {}
    monster_level = data.get('monster_level', character.realm_level)
    monster_type = data.get('monster_type', 'normal')  # normal, elite, boss
    
    rewards = {
        'equipment': None,
        'skill_proficiency': None
    }
    
    # 装备掉落概率：普通15%，精英35%，Boss 70%
    drop_rates = {'normal': 0.15, 'elite': 0.35, 'boss': 0.70}
    drop_rate = drop_rates.get(monster_type, 0.15)
    
    if random.random() < drop_rate:
        equip = generate_equipment(monster_level, character.id)
        if equip:
            db.session.flush()  # 确保装备获得ID
            rewards['equipment'] = equip.to_dict()
    
    # 战斗也可以提升技能熟练度
    skills = character.get_available_skills()
    if skills and random.random() < 0.4:
        skill = random.choice(skills)
        proficiency = random.randint(5, 15)
        if monster_type == 'elite':
            proficiency *= 2
        elif monster_type == 'boss':
            proficiency *= 3
        upgraded, new_level = character.add_skill_proficiency(skill['name'], proficiency)
        if upgraded:
            rewards['skill_proficiency'] = {
                'skill_name': skill['name'],
                'new_level': new_level
            }
    
    db.session.commit()
    
    return jsonify({
        'success': True,
        'rewards': rewards,
        'character': character.to_dict()
    })

@app.route('/api/game/cultivate', methods=['POST'])
@login_required
def api_cultivate():
    """普通修炼 - 快速获得少量经验，冷却短"""
    character = get_current_character()
    if not character:
        return jsonify({'success': False, 'message': '请先创建角色'})
    
    # 检查冷却
    cd = character.get_cooldown('cultivate')
    if cd > 0:
        return jsonify({'success': False, 'message': f'修炼冷却中（{int(cd)}秒）', 'cooldown': cd})
    
    # 计算获得的经验
    base_exp = 15 + character.realm_level * 8
    exp_gained = int(base_exp * random.uniform(0.8, 1.3))
    
    # 顿悟概率 5%
    enlightenment = random.random() < 0.05
    if enlightenment:
        exp_gained *= 3
    
    # 随机增加技能熟练度
    skill_upgraded = None
    skills = character.get_available_skills()
    if skills and random.random() < 0.3:
        skill = random.choice(skills)
        proficiency = random.randint(3, 8)
        upgraded, new_level = character.add_skill_proficiency(skill['name'], proficiency)
        if upgraded:
            skill_upgraded = {"name": skill['name'], "level": new_level}
    
    character.exp += exp_gained
    character.last_cultivate = datetime.utcnow()
    
    # 恢复MP
    stats = character.calculate_stats()
    mp_recover = int(stats['max_mp'] * 0.1)
    character.current_mp = min(stats['max_mp'], character.current_mp + mp_recover)
    
    db.session.commit()
    
    message = f"修炼完成，获得 {exp_gained} 经验"
    if enlightenment:
        message = f"✨ 顿悟！获得 {exp_gained} 经验"
    if skill_upgraded:
        message += f"，{skill_upgraded['name']}提升到 {skill_upgraded['level']} 级！"
    
    return jsonify({
        'success': True,
        'message': message,
        'exp_gained': exp_gained,
        'enlightenment': enlightenment,
        'skill_upgraded': skill_upgraded,
        'character': character.to_dict()
    })

@app.route('/api/game/meditate', methods=['POST'])
@login_required
def api_meditate():
    """闭关修炼 - 获得大量经验，冷却长"""
    character = get_current_character()
    if not character:
        return jsonify({'success': False, 'message': '请先创建角色'})
    
    # 检查冷却
    cd = character.get_cooldown('meditate')
    if cd > 0:
        return jsonify({'success': False, 'message': f'闭关冷却中（{int(cd)}秒）', 'cooldown': cd})
    
    # 计算获得的经验（是普通修炼的3-5倍）
    base_exp = 60 + character.realm_level * 30
    exp_gained = int(base_exp * random.uniform(0.9, 1.5))
    
    # 顿悟概率更高 15%
    enlightenment = random.random() < 0.15
    if enlightenment:
        exp_gained *= 2.5
        exp_gained = int(exp_gained)
    
    # 技能熟练度提升更多
    skill_upgraded = None
    skills = character.get_available_skills()
    if skills:
        skill = random.choice(skills)
        proficiency = random.randint(15, 30)
        upgraded, new_level = character.add_skill_proficiency(skill['name'], proficiency)
        if upgraded:
            skill_upgraded = {"name": skill['name'], "level": new_level}
    
    character.exp += exp_gained
    character.last_meditate = datetime.utcnow()
    
    # 完全恢复状态
    stats = character.calculate_stats()
    character.current_hp = stats['max_hp']
    character.current_mp = stats['max_mp']
    
    db.session.commit()
    
    message = f"🧘 闭关结束，获得 {exp_gained} 经验，恢复满状态"
    if enlightenment:
        message = f"🌟 闭关大成！获得 {exp_gained} 经验"
    if skill_upgraded:
        message += f"，领悟 {skill_upgraded['name']} 第{skill_upgraded['level']}层！"
    
    return jsonify({
        'success': True,
        'message': message,
        'exp_gained': exp_gained,
        'enlightenment': enlightenment,
        'skill_upgraded': skill_upgraded,
        'character': character.to_dict()
    })

@app.route('/api/game/adventure', methods=['POST'])
@login_required
def api_adventure():
    """历练 - 随机事件，可获得装备和技能"""
    character = get_current_character()
    if not character:
        return jsonify({'success': False, 'message': '请先创建角色'})
    
    # 检查冷却
    cd = character.get_cooldown('adventure')
    if cd > 0:
        return jsonify({'success': False, 'message': f'历练冷却中（{int(cd)}秒）', 'cooldown': cd})
    
    # 随机选择事件
    event = random.choice(ADVENTURE_EVENTS)
    exp_gained = random.randint(*event['exp'])
    stone_gained = random.randint(*event['stone'])
    
    results = {
        'event_name': event['name'],
        'event_type': event['type'],
        'exp_gained': exp_gained,
        'stone_gained': stone_gained,
        'skill_learned': None,
        'equipment_found': None,
        'hp_lost': 0
    }
    
    character.exp += exp_gained
    character.spirit_stones += stone_gained
    
    # 危险事件损失HP
    if 'hp_cost' in event:
        stats = character.calculate_stats()
        hp_cost = int(stats['max_hp'] * random.uniform(*event['hp_cost']))
        character.current_hp = max(1, character.current_hp - hp_cost)
        results['hp_lost'] = hp_cost
    
    # 可能习得技能
    if 'skill_chance' in event and random.random() < event['skill_chance']:
        available_skills = [name for name, skill in SKILLS.items() 
                          if skill['realm_req'] <= character.realm_level + 2]
        if available_skills:
            new_skill = random.choice(available_skills)
            if character.learn_skill(new_skill):
                results['skill_learned'] = new_skill
    
    # 可能获得装备
    if 'equip_chance' in event and random.random() < event['equip_chance']:
        equip = generate_equipment(character.realm_level, character.id)
        if equip:
            db.session.flush()  # 确保装备获得ID
            results['equipment_found'] = equip.to_dict()
    
    character.last_adventure = datetime.utcnow()
    db.session.commit()
    
    # 构建消息
    message = f"🗺️ {event['name']}！获得 {exp_gained} 经验"
    if stone_gained > 0:
        message += f"，{stone_gained} 灵石"
    if results['hp_lost'] > 0:
        message += f"，损失 {results['hp_lost']} 生命"
    if results['skill_learned']:
        message += f"，习得【{results['skill_learned']}】！"
    if results['equipment_found']:
        eq = results['equipment_found']
        message += f"，获得{eq['quality']}品质【{eq['name']}】！"
    
    return jsonify({
        'success': True,
        'message': message,
        'results': results,
        'character': character.to_dict()
    })

def generate_equipment(realm_level, character_id=None):
    """生成随机装备"""
    # 如果没有传入character_id，获取当前角色
    if character_id is None:
        character = get_current_character()
        if not character:
            return None
        character_id = character.id
    
    # 确定装备类型
    equip_type = random.choice(['weapon', 'armor', 'accessory'])
    templates = EQUIPMENT_TEMPLATES[equip_type]
    
    # 根据境界选择装备模板，确保索引有效
    max_index = min(len(templates) - 1, max(0, (realm_level - 1) // 2))
    template_index = random.randint(0, max_index)
    template = templates[template_index]
    
    # 确定品质 - 使用随机数确定
    quality = "普通"
    rand = random.random()
    cumulative = 0
    for q in ["仙器", "传说", "史诗", "精良", "优秀", "普通"]:
        if q in QUALITY_DROP_RATE:
            rate = QUALITY_DROP_RATE[q]
            if rand < cumulative + rate:
                quality = q
                break
            cumulative += rate
    
    mult = QUALITY_MULT.get(quality, 1.0)
    
    # 根据品质调整装备名称
    quality_prefix = {
        "优秀": "精制",
        "精良": "上品",
        "史诗": "极品",
        "传说": "传说级",
        "仙器": "仙阶"
    }
    prefix = quality_prefix.get(quality, "")
    equip_name = f"{prefix}{template['name']}" if prefix else template['name']
    
    # 创建装备
    try:
        equip = Equipment(
            character_id=character_id,
            name=equip_name,
            type=equip_type,
            quality=quality,
            level=realm_level,
            attack_bonus=int(template.get('base_atk', 0) * mult * (1 + realm_level * 0.1)),
            defense_bonus=int(template.get('base_def', 0) * mult * (1 + realm_level * 0.1)),
            hp_bonus=int(template.get('base_hp', 0) * mult * (1 + realm_level * 0.1)),
            mp_bonus=int(template.get('base_mp', 0) * mult * (1 + realm_level * 0.1)),
        )
        db.session.add(equip)
        return equip
    except Exception as e:
        print(f"生成装备错误: {e}")
        return None

@app.route('/api/game/breakthrough', methods=['POST'])
@login_required
def api_breakthrough():
    """突破境界"""
    character = get_current_character()
    if not character:
        return jsonify({'success': False, 'message': '请先创建角色'})
    
    if not character.can_breakthrough():
        return jsonify({'success': False, 'message': '经验不足或已达最高境界'})
    
    realm_info = character.get_realm_info()
    
    # 突破成功率
    success_rate = max(0.3, 0.9 - character.realm_level * 0.04)
    
    if random.random() < success_rate:
        character.realm_level += 1
        new_realm_info = character.get_realm_info()
        
        # 恢复满状态
        stats = character.calculate_stats()
        character.current_hp = stats['max_hp']
        character.current_mp = stats['max_mp']
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'breakthrough': True,
            'message': f'🎊 恭喜突破至{new_realm_info["title"]}！',
            'new_realm': new_realm_info['title'],
            'character': character.to_dict()
        })
    else:
        exp_loss = int(realm_info['exp_required'] * 0.1)
        character.exp = max(0, character.exp - exp_loss)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'breakthrough': False,
            'message': f'突破失败！损失 {exp_loss} 点经验',
            'character': character.to_dict()
        })

@app.route('/api/game/rest', methods=['POST'])
@login_required
def api_rest():
    """休息恢复"""
    character = get_current_character()
    if not character:
        return jsonify({'success': False, 'message': '请先创建角色'})
    
    stats = character.calculate_stats()
    
    hp_recover = int(stats['max_hp'] * 0.3)
    mp_recover = int(stats['max_mp'] * 0.3)
    
    character.current_hp = min(stats['max_hp'], character.current_hp + hp_recover)
    character.current_mp = min(stats['max_mp'], character.current_mp + mp_recover)
    
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': f'恢复 {hp_recover} 生命和 {mp_recover} 灵力',
        'character': character.to_dict()
    })

@app.route('/api/monsters', methods=['GET'])
@login_required
def api_get_monsters():
    """获取怪物列表"""
    character = get_current_character()
    if not character:
        return jsonify({'success': False, 'message': '请先创建角色'})
    
    # 根据玩家境界生成怪物
    realm = character.realm_level
    monsters = []
    
    # 怪物模板
    monster_templates = [
        {"name": "山野妖狐", "type": "normal", "ai": "aggressive"},
        {"name": "游荡鬼修", "type": "normal", "ai": "aggressive"},
        {"name": "青皮蛇妖", "type": "normal", "ai": "ranged"},
        {"name": "山魈", "type": "elite", "ai": "aggressive"},
        {"name": "铜甲尸", "type": "elite", "ai": "defensive"},
        {"name": "鬼将军", "type": "elite", "ai": "aggressive"},
        {"name": "妖兽黑蛟", "type": "boss", "ai": "ranged"},
        {"name": "邪修长老", "type": "boss", "ai": "ranged"},
    ]
    
    for i, template in enumerate(monster_templates):
        level = max(1, realm - 2 + i)
        base_hp = 80 + level * 50
        base_atk = 10 + level * 8
        base_def = 5 + level * 4
        
        multiplier = 1.0
        if template['type'] == 'elite':
            multiplier = 1.5
        elif template['type'] == 'boss':
            multiplier = 2.5
        
        monsters.append({
            'id': i + 1,
            'name': template['name'],
            'type': template['type'],
            'level': level,
            'hp': int(base_hp * multiplier),
            'attack': int(base_atk * multiplier),
            'defense': int(base_def * multiplier),
            'exp_reward': int(20 * level * multiplier),
            'stone_reward': int(10 * level * multiplier),
            'ai_pattern': template['ai'],
        })
    
    return jsonify({
        'success': True,
        'monsters': monsters
    })

@app.route('/api/realms', methods=['GET'])
def api_get_realms():
    """获取境界列表"""
    return jsonify({
        'success': True,
        'cultivation_realms': CULTIVATION_REALMS,
        'martial_realms': MARTIAL_REALMS
    })

@app.route('/api/skills', methods=['GET'])
@login_required
def api_get_skills():
    """获取玩家技能列表（含等级）"""
    character = get_current_character()
    if not character:
        return jsonify({
            'success': True,
            'skills': []
        })
    
    # 获取带等级的技能
    skills = character.get_available_skills()
    
    return jsonify({
        'success': True,
        'skills': skills
    })

@app.route('/api/sects', methods=['GET'])
def api_get_sects():
    """获取门派列表"""
    return jsonify({
        'success': True,
        'sects': SECTS
    })

@app.route('/api/equipment', methods=['GET'])
@login_required
def api_get_equipment():
    """获取角色装备列表"""
    character = get_current_character()
    if not character:
        return jsonify({'success': False, 'message': '未找到角色'}), 404
    
    equipment_list = Equipment.query.filter_by(character_id=character.id).all()
    result = []
    for eq in equipment_list:
        eq_info = eq.to_dict()
        eq_info['description'] = (
            f"{eq.quality}品质{eq.type}，"
            f"攻击+{eq.attack_bonus} 防御+{eq.defense_bonus}"
            f" 生命+{eq.hp_bonus} 灵力+{eq.mp_bonus}"
        )
        result.append(eq_info)
    
    return jsonify({
        'success': True,
        'equipment': result
    })

@app.route('/api/equipment/<int:equip_id>/toggle', methods=['POST'])
@login_required
def api_toggle_equipment(equip_id):
    """装备/卸下装备"""
    character = get_current_character()
    if not character:
        return jsonify({'success': False, 'message': '未找到角色'}), 404
    
    equipment = Equipment.query.filter_by(id=equip_id, character_id=character.id).first()
    if not equipment:
        return jsonify({'success': False, 'message': '装备不存在'}), 404
    
    if equipment.is_equipped:
        # 卸下装备
        equipment.is_equipped = False
        message = f'已卸下 {equipment.name}'
    else:
        # 先卸下同类型装备
        same_type = Equipment.query.filter_by(
            character_id=character.id, 
            type=equipment.type,
            is_equipped=True
        ).first()
        if same_type:
            same_type.is_equipped = False

        equipment.is_equipped = True
        message = f'已装备 {equipment.name}'
    
    db.session.commit()
    
    return jsonify({
        'success': True,
        'message': message,
        'equipped': equipment.is_equipped
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
