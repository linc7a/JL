"""
剑来·修仙录 - 游戏逻辑模块
处理修炼、战斗、境界突破等核心逻辑
"""
import random
from models import (
    db, Character, Equipment, Skill, BattleLog, Monster,
    CULTIVATION_REALMS, MARTIAL_REALMS, QUALITY_MULTIPLIERS
)

# ============ 修炼系统 ============

def cultivate(character):
    """
    修炼获取经验
    返回：(成功标志, 消息, 是否顿悟, 经验获得)
    """
    base_exp = 10 + character.realm_level * 5
    
    # 灵力消耗检查
    mp_cost = 10
    if character.mp < mp_cost:
        return False, "灵力不足，请先休息恢复", False, 0
    
    character.mp -= mp_cost
    
    # 计算经验（受神识和气运影响）
    spirit_bonus = 1 + character.spirit / 200
    luck_bonus = 1 + character.luck / 100
    
    # 顿悟判定（1% + 气运加成）
    enlightenment_chance = 0.01 + character.luck / 1000
    is_enlightenment = random.random() < enlightenment_chance
    
    if is_enlightenment:
        exp_gained = int(base_exp * spirit_bonus * luck_bonus * 3)
        message = f"💫 心有所悟！获得 {exp_gained} 点经验"
    else:
        exp_gained = int(base_exp * spirit_bonus * luck_bonus)
        message = f"🧘 静心修炼，获得 {exp_gained} 点经验"
    
    character.exp += exp_gained
    db.session.commit()
    
    return True, message, is_enlightenment, exp_gained


def rest(character):
    """
    休息恢复HP和MP
    """
    hp_recover = int(character.max_hp * 0.3)
    mp_recover = int(character.max_mp * 0.3)
    
    character.hp = min(character.max_hp, character.hp + hp_recover)
    character.mp = min(character.max_mp, character.mp + mp_recover)
    
    db.session.commit()
    
    return True, f"💤 休息完毕，恢复 {hp_recover} 生命和 {mp_recover} 灵力"


# ============ 境界突破 ============

def breakthrough(character):
    """
    尝试境界突破
    返回：(成功标志, 消息, 新技能列表)
    """
    current_level = character.realm_level
    
    # 检查是否已达最高境界
    if current_level >= 15:
        return False, "已达最高境界，无法继续突破", []
    
    # 获取下一境界信息
    next_level = current_level + 1
    next_realm = CULTIVATION_REALMS.get(next_level)
    
    if not next_realm:
        return False, "无法获取境界信息", []
    
    # 检查经验是否足够
    exp_required = next_realm['exp_required']
    if character.exp < exp_required:
        return False, f"经验不足，需要 {exp_required} 点经验", []
    
    # 突破成功率计算
    success_rate = 0.8 - (next_level - 1) * 0.03  # 境界越高成功率越低
    success_rate = max(0.3, min(0.95, success_rate))  # 限制在30%-95%
    
    # 气运加成
    luck_bonus = character.luck / 500
    success_rate = min(0.98, success_rate + luck_bonus)
    
    if random.random() > success_rate:
        # 突破失败
        exp_loss = int(character.exp * 0.1)
        character.exp -= exp_loss
        db.session.commit()
        return False, f"💔 突破失败！损失 {exp_loss} 点经验", []
    
    # 突破成功
    character.realm_level = next_level
    character.exp -= exp_required
    
    # 获取属性加成
    category = next_realm['category']
    
    # 基础属性提升
    hp_bonus = 50 + next_level * 20
    mp_bonus = 30 + next_level * 10
    attack_bonus = 5 + next_level * 2
    defense_bonus = 3 + next_level * 1
    spirit_bonus = 2 + next_level
    
    # 不同境界类型的加成
    if category == '中五境':
        hp_bonus *= 1.5
        mp_bonus *= 1.5
    elif category == '上五境':
        hp_bonus *= 2
        mp_bonus *= 2
        attack_bonus *= 1.5
        defense_bonus *= 1.5
        spirit_bonus *= 2
    
    character.max_hp += int(hp_bonus)
    character.max_mp += int(mp_bonus)
    character.hp = character.max_hp
    character.mp = character.max_mp
    character.attack += int(attack_bonus)
    character.defense += int(defense_bonus)
    character.spirit += int(spirit_bonus)
    
    # 学习新技能
    new_skills = learn_realm_skills(character, next_level)
    
    db.session.commit()
    
    skill_names = [s.name for s in new_skills]
    message = f"⚡ 突破成功！晋升至【{next_realm['title']}】"
    
    return True, message, skill_names


def learn_realm_skills(character, realm_level):
    """
    根据境界学习新技能
    """
    skill_data = {
        2: {'name': '凝气诀', 'type': 'attack', 'damage': 1.2, 'mp_cost': 15,
            'description': '凝聚灵气化为攻击'},
        3: {'name': '护体罡气', 'type': 'defense', 'damage': 0, 'mp_cost': 20,
            'description': '以灵气护体，提升防御'},
        4: {'name': '回春诀', 'type': 'heal', 'damage': 0.3, 'mp_cost': 25,
            'description': '调息运气，恢复生命'},
        5: {'name': '灵气爆发', 'type': 'buff', 'damage': 0, 'mp_cost': 30,
            'description': '短时间内大幅提升攻击'},
        6: {'name': '剑气斩', 'type': 'attack', 'damage': 1.5, 'mp_cost': 35,
            'description': '以灵气化剑，威力惊人'},
        7: {'name': '观海心法', 'type': 'heal', 'damage': 0.5, 'mp_cost': 40,
            'description': '深层次的恢复技能'},
        8: {'name': '龙门诀', 'type': 'attack', 'damage': 1.8, 'mp_cost': 50,
            'description': '鱼跃龙门，攻击力暴涨'},
        9: {'name': '金丹护体', 'type': 'defense', 'damage': 0, 'mp_cost': 45,
            'description': '金丹境的防御秘术'},
        10: {'name': '元婴出窍', 'type': 'attack', 'damage': 2.0, 'mp_cost': 60,
             'description': '元婴离体攻击敌人'},
        11: {'name': '玉璞归真', 'type': 'heal', 'damage': 0.7, 'mp_cost': 55,
             'description': '返璞归真的治疗术'},
        12: {'name': '仙人指路', 'type': 'attack', 'damage': 2.5, 'mp_cost': 70,
             'description': '仙人境的攻击秘术'},
        13: {'name': '飞升之力', 'type': 'buff', 'damage': 0, 'mp_cost': 80,
             'description': '飞升境的增益术'},
        14: {'name': '归真剑意', 'type': 'attack', 'damage': 3.0, 'mp_cost': 90,
             'description': '十四境的剑道真意'},
        15: {'name': '斩道一剑', 'type': 'attack', 'damage': 4.0, 'mp_cost': 100,
             'description': '最强之剑，斩断天道'}
    }
    
    new_skills = []
    
    if realm_level in skill_data:
        data = skill_data[realm_level]
        skill = Skill(
            character_id=character.id,
            name=data['name'],
            type=data['type'],
            damage_multiplier=data['damage'],
            mp_cost=data['mp_cost'],
            description=data['description'],
            level=1
        )
        db.session.add(skill)
        new_skills.append(skill)
    
    return new_skills


# ============ 装备系统 ============

EQUIPMENT_TEMPLATES = {
    'weapon': [
        {'name': '青锋剑', 'base_attack': 10},
        {'name': '玄铁刀', 'base_attack': 15},
        {'name': '落日弓', 'base_attack': 12},
        {'name': '破魂枪', 'base_attack': 18},
        {'name': '七星剑', 'base_attack': 25},
        {'name': '龙渊剑', 'base_attack': 35},
        {'name': '轩辕剑', 'base_attack': 50},
    ],
    'armor': [
        {'name': '布衣', 'base_defense': 5, 'base_hp': 20},
        {'name': '皮甲', 'base_defense': 10, 'base_hp': 40},
        {'name': '锁子甲', 'base_defense': 15, 'base_hp': 60},
        {'name': '玄武甲', 'base_defense': 25, 'base_hp': 100},
        {'name': '金鳞甲', 'base_defense': 35, 'base_hp': 150},
        {'name': '天蚕宝甲', 'base_defense': 50, 'base_hp': 200},
    ],
    'accessory': [
        {'name': '灵石戒指', 'base_mp': 20, 'base_spirit': 5},
        {'name': '聚灵珠', 'base_mp': 40, 'base_spirit': 10},
        {'name': '护心镜', 'base_hp': 50, 'base_defense': 5},
        {'name': '风云令', 'base_attack': 8, 'base_luck': 5},
        {'name': '乾坤袋', 'base_luck': 10, 'base_spirit': 15},
        {'name': '混元珠', 'base_attack': 15, 'base_defense': 10, 'base_spirit': 20},
    ]
}


def generate_random_equipment(character_level):
    """
    生成随机装备
    """
    eq_type = random.choice(['weapon', 'armor', 'accessory'])
    templates = EQUIPMENT_TEMPLATES[eq_type]
    
    # 根据等级选择装备范围
    max_index = min(len(templates) - 1, character_level // 2)
    template = random.choice(templates[:max_index + 1])
    
    # 随机品质
    quality_roll = random.random()
    if quality_roll < 0.5:
        quality = 'common'
    elif quality_roll < 0.8:
        quality = 'rare'
    elif quality_roll < 0.95:
        quality = 'epic'
    else:
        quality = 'legendary'
    
    multiplier = QUALITY_MULTIPLIERS[quality]
    
    equipment = Equipment(
        name=template['name'],
        type=eq_type,
        quality=quality,
        attack_bonus=int(template.get('base_attack', 0) * multiplier),
        defense_bonus=int(template.get('base_defense', 0) * multiplier),
        max_hp_bonus=int(template.get('base_hp', 0) * multiplier),
        max_mp_bonus=int(template.get('base_mp', 0) * multiplier),
        spirit_bonus=int(template.get('base_spirit', 0) * multiplier),
        luck_bonus=int(template.get('base_luck', 0) * multiplier)
    )
    
    return equipment


def equip_item(character, equipment):
    """
    装备物品，自动卸下同类型装备
    """
    # 检查是否已装备同类型物品
    for eq in character.equipment:
        if eq.type == equipment.type and eq.is_equipped:
            unequip_item(character, eq)
    
    equipment.is_equipped = True
    
    # 应用属性加成
    character.attack += equipment.attack_bonus
    character.defense += equipment.defense_bonus
    character.max_hp += equipment.max_hp_bonus
    character.max_mp += equipment.max_mp_bonus
    character.spirit += equipment.spirit_bonus
    character.luck += equipment.luck_bonus
    
    db.session.commit()


def unequip_item(character, equipment):
    """
    卸下装备
    """
    equipment.is_equipped = False
    
    # 移除属性加成
    character.attack -= equipment.attack_bonus
    character.defense -= equipment.defense_bonus
    character.max_hp -= equipment.max_hp_bonus
    character.max_mp -= equipment.max_mp_bonus
    character.spirit -= equipment.spirit_bonus
    character.luck -= equipment.luck_bonus
    
    # 确保属性不会变成负数
    character.attack = max(1, character.attack)
    character.defense = max(1, character.defense)
    character.max_hp = max(10, character.max_hp)
    character.max_mp = max(10, character.max_mp)
    
    # 如果当前HP/MP超过最大值，调整
    character.hp = min(character.hp, character.max_hp)
    character.mp = min(character.mp, character.max_mp)
    
    db.session.commit()


# ============ 战斗系统 ============

MONSTER_DATA = {
    'forest': [
        {'name': '妖狐', 'hp': 100, 'attack': 15, 'defense': 5, 'exp': 20, 'level': 1},
        {'name': '蛇妖', 'hp': 120, 'attack': 18, 'defense': 8, 'exp': 25, 'level': 2},
        {'name': '树妖', 'hp': 150, 'attack': 12, 'defense': 15, 'exp': 30, 'level': 3},
    ],
    'mountain': [
        {'name': '山魈', 'hp': 200, 'attack': 25, 'defense': 12, 'exp': 45, 'level': 4},
        {'name': '岩甲兽', 'hp': 250, 'attack': 20, 'defense': 25, 'exp': 55, 'level': 5},
        {'name': '云雾蛟', 'hp': 300, 'attack': 35, 'defense': 18, 'exp': 70, 'level': 6},
    ],
    'swamp': [
        {'name': '毒蛙王', 'hp': 350, 'attack': 40, 'defense': 20, 'exp': 90, 'level': 6},
        {'name': '沼泽蛟', 'hp': 400, 'attack': 45, 'defense': 25, 'exp': 110, 'level': 7},
        {'name': '瘴气魔', 'hp': 450, 'attack': 50, 'defense': 30, 'exp': 130, 'level': 8},
    ],
    'ruins': [
        {'name': '傀儡', 'hp': 500, 'attack': 55, 'defense': 40, 'exp': 160, 'level': 8},
        {'name': '怨灵', 'hp': 450, 'attack': 65, 'defense': 25, 'exp': 180, 'level': 9},
        {'name': '上古守卫', 'hp': 600, 'attack': 60, 'defense': 45, 'exp': 200, 'level': 10},
    ],
    'abyss': [
        {'name': '妖王', 'hp': 800, 'attack': 80, 'defense': 50, 'exp': 280, 'level': 10},
        {'name': '魔龙', 'hp': 1000, 'attack': 90, 'defense': 60, 'exp': 350, 'level': 11},
        {'name': '深渊领主', 'hp': 1200, 'attack': 100, 'defense': 70, 'exp': 420, 'level': 12},
    ],
    'heaven': [
        {'name': '堕仙', 'hp': 1500, 'attack': 120, 'defense': 80, 'exp': 500, 'level': 12},
        {'name': '天魔', 'hp': 2000, 'attack': 150, 'defense': 100, 'exp': 650, 'level': 14},
        {'name': '魔神', 'hp': 3000, 'attack': 200, 'defense': 120, 'exp': 1000, 'level': 15},
    ]
}


def get_monster_for_area(area_id):
    """
    获取区域内的随机怪物
    """
    if area_id not in MONSTER_DATA:
        return None
    
    monsters = MONSTER_DATA[area_id]
    monster_template = random.choice(monsters)
    
    return monster_template


def calculate_battle_result(character, monster_data, use_skill=None):
    """
    计算回合制战斗结果
    返回: (victory, battle_log, exp_gained, equipment_drop)
    """
    battle_log = []
    
    char_hp = character.hp
    char_mp = character.mp
    char_attack = character.attack
    char_defense = character.defense
    
    monster_hp = monster_data['hp']
    monster_attack = monster_data['attack']
    monster_defense = monster_data['defense']
    
    battle_log.append(f"⚔️ 遭遇 {monster_data['name']} (Lv.{monster_data['level']})")
    
    round_num = 0
    max_rounds = 30
    
    while char_hp > 0 and monster_hp > 0 and round_num < max_rounds:
        round_num += 1
        
        # 玩家攻击
        damage = max(1, char_attack - monster_defense // 2)
        damage = int(damage * random.uniform(0.9, 1.1))  # 伤害浮动
        
        # 暴击判定
        crit_chance = 0.1 + character.luck / 200
        is_crit = random.random() < crit_chance
        if is_crit:
            damage = int(damage * 1.5)
            battle_log.append(f"💥 暴击！造成 {damage} 点伤害")
        else:
            battle_log.append(f"🗡️ 攻击造成 {damage} 点伤害")
        
        monster_hp -= damage
        
        if monster_hp <= 0:
            break
        
        # 怪物攻击
        monster_damage = max(1, monster_attack - char_defense // 2)
        monster_damage = int(monster_damage * random.uniform(0.9, 1.1))
        
        # 闪避判定
        dodge_chance = 0.05 + character.luck / 300
        if random.random() < dodge_chance:
            battle_log.append(f"✨ 闪避了敌人的攻击！")
        else:
            char_hp -= monster_damage
            battle_log.append(f"💔 受到 {monster_damage} 点伤害")
    
    victory = monster_hp <= 0
    exp_gained = 0
    equipment_drop = None
    
    if victory:
        battle_log.append(f"🎉 战斗胜利！击败了 {monster_data['name']}")
        
        # 经验奖励
        exp_gained = monster_data['exp']
        level_diff = monster_data['level'] - character.realm_level
        if level_diff > 0:
            exp_gained = int(exp_gained * (1 + level_diff * 0.2))
        
        character.exp += exp_gained
        character.battles_won += 1
        battle_log.append(f"📈 获得 {exp_gained} 点经验")
        
        # 装备掉落
        drop_chance = 0.15 + character.luck / 200
        if random.random() < drop_chance:
            equipment_drop = generate_random_equipment(character.realm_level)
            equipment_drop.character_id = character.id
            db.session.add(equipment_drop)
            battle_log.append(f"🎁 获得装备：{equipment_drop.name}")
    else:
        if round_num >= max_rounds:
            battle_log.append(f"⏰ 战斗超时，双方撤退")
        else:
            battle_log.append(f"💀 战斗失败...")
        character.battles_lost += 1
    
    # 更新角色状态
    character.hp = max(1, char_hp)  # 至少保留1点HP
    character.mp = char_mp
    
    db.session.commit()
    
    return victory, battle_log, exp_gained, equipment_drop


def record_battle(character, monster_name, victory, exp_gained):
    """
    记录战斗日志到数据库
    """
    battle_log = BattleLog(
        character_id=character.id,
        monster_name=monster_name,
        victory=victory,
        exp_gained=exp_gained
    )
    db.session.add(battle_log)
    db.session.commit()
    
    return battle_log


# ============ 获取角色完整信息 ============

def get_character_info(character):
    """
    获取角色完整信息（用于API返回）
    """
    realm_info = CULTIVATION_REALMS.get(character.realm_level, {})
    next_realm = CULTIVATION_REALMS.get(character.realm_level + 1, {})
    
    exp_required = next_realm.get('exp_required', character.exp)
    can_breakthrough = character.exp >= exp_required and character.realm_level < 15
    
    return {
        'id': character.id,
        'name': character.name,
        'sect': character.sect,
        'realm_level': character.realm_level,
        'realm_title': realm_info.get('title', '未知境界'),
        'realm_category': realm_info.get('category', ''),
        'hp': character.hp,
        'max_hp': character.max_hp,
        'mp': character.mp,
        'max_mp': character.max_mp,
        'exp': character.exp,
        'exp_required': exp_required,
        'attack': character.attack,
        'defense': character.defense,
        'spirit': character.spirit,
        'luck': character.luck,
        'spirit_stones': character.spirit_stones,
        'battles_won': character.battles_won,
        'battles_lost': character.battles_lost,
        'can_breakthrough': can_breakthrough
    }


def get_equipment_info(equipment):
    """
    获取装备信息（用于API返回）
    """
    return {
        'id': equipment.id,
        'name': equipment.name,
        'type': equipment.type,
        'quality': equipment.quality,
        'attack_bonus': equipment.attack_bonus,
        'defense_bonus': equipment.defense_bonus,
        'max_hp_bonus': equipment.max_hp_bonus,
        'max_mp_bonus': equipment.max_mp_bonus,
        'spirit_bonus': equipment.spirit_bonus,
        'luck_bonus': equipment.luck_bonus,
        'is_equipped': equipment.is_equipped
    }


def get_skill_info(skill):
    """
    获取技能信息（用于API返回）
    """
    return {
        'id': skill.id,
        'name': skill.name,
        'type': skill.type,
        'damage_multiplier': skill.damage_multiplier,
        'mp_cost': skill.mp_cost,
        'description': skill.description,
        'level': skill.level,
        'cooldown': skill.cooldown,
        'actual_damage': skill.damage_multiplier * (1 + skill.level * 0.1)
    }
