"""
剑来修仙游戏 - 数据库模型
完整境界体系：练气境界 + 武道境界
"""
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash
import json

db = SQLAlchemy()

# ==================== 技能升级系统 ====================
SKILL_LEVEL_BONUS = {
    1: {"damage_mult": 1.0, "effect_scale": 1.0},
    2: {"damage_mult": 1.2, "effect_scale": 1.15},
    3: {"damage_mult": 1.5, "effect_scale": 1.3},
    4: {"damage_mult": 1.9, "effect_scale": 1.5},
    5: {"damage_mult": 2.5, "effect_scale": 1.8},
}
SKILL_UPGRADE_REQ = {1: 0, 2: 50, 3: 150, 4: 400, 5: 1000}

# ==================== 装备品质系统 ====================
QUALITY_COLORS = {"普通": "#9d9d9d", "优秀": "#1eff00", "精良": "#0070dd", "史诗": "#a335ee", "传说": "#ff8000", "仙器": "#e6cc80"}
QUALITY_MULT = {"普通": 1.0, "优秀": 1.3, "精良": 1.7, "史诗": 2.2, "传说": 3.0, "仙器": 5.0}
QUALITY_DROP_RATE = {"普通": 0.5, "优秀": 0.3, "精良": 0.15, "史诗": 0.04, "传说": 0.009, "仙器": 0.001}

EQUIPMENT_TEMPLATES = {
    "weapon": [
        {"name": "铁剑", "base_atk": 8}, {"name": "青锋剑", "base_atk": 18},
        {"name": "寒冰剑", "base_atk": 35}, {"name": "烈焰刀", "base_atk": 60},
        {"name": "玄铁重剑", "base_atk": 100}, {"name": "天问剑", "base_atk": 160},
    ],
    "armor": [
        {"name": "布衣", "base_def": 5, "base_hp": 30}, {"name": "皮甲", "base_def": 15, "base_hp": 60},
        {"name": "锁子甲", "base_def": 30, "base_hp": 120}, {"name": "玄铁甲", "base_def": 55, "base_hp": 200},
        {"name": "金丝软甲", "base_def": 90, "base_hp": 350}, {"name": "龙鳞甲", "base_def": 140, "base_hp": 550},
    ],
    "accessory": [
        {"name": "玉佩", "base_mp": 15}, {"name": "灵石戒指", "base_mp": 35},
        {"name": "护身符", "base_mp": 60}, {"name": "储物袋", "base_mp": 100},
        {"name": "乾坤袋", "base_mp": 160},
    ],
}

# 历练事件
ADVENTURE_EVENTS = [
    {"type": "combat", "name": "遭遇山贼", "exp": (15, 40), "stone": (8, 20)},
    {"type": "combat", "name": "妖兽袭击", "exp": (25, 60), "stone": (12, 30)},
    {"type": "treasure", "name": "发现宝箱", "exp": (10, 25), "stone": (25, 60)},
    {"type": "skill", "name": "高人指点", "exp": (40, 100), "stone": (5, 15), "skill_chance": 0.25},
    {"type": "skill", "name": "残缺秘籍", "exp": (30, 60), "stone": (0, 10), "skill_chance": 0.15},
    {"type": "danger", "name": "陷入险境", "exp": (60, 120), "stone": (0, 0), "hp_cost": (0.15, 0.35)},
    {"type": "fortune", "name": "机缘巧合", "exp": (100, 200), "stone": (40, 100), "skill_chance": 0.2},
    {"type": "relic", "name": "发现遗迹", "exp": (120, 250), "stone": (60, 150), "equip_chance": 0.35},
]

# ==================== 练气境界系统 ====================
# 下五境
LOWER_FIVE_REALMS = {
    1: {"name": "铜皮境", "title": "铜皮境", "exp_required": 100, "hp_bonus": 20, "atk_bonus": 5, "def_bonus": 10},
    2: {"name": "草根境", "title": "草根境", "exp_required": 300, "hp_bonus": 40, "atk_bonus": 10, "def_bonus": 15},
    3: {"name": "柳筋境", "title": "柳筋境", "exp_required": 800, "hp_bonus": 70, "atk_bonus": 18, "def_bonus": 22},
    4: {"name": "骨气境", "title": "骨气境", "exp_required": 2000, "hp_bonus": 120, "atk_bonus": 30, "def_bonus": 35},
    5: {"name": "铸炉境", "title": "铸炉境", "exp_required": 5000, "hp_bonus": 200, "atk_bonus": 50, "def_bonus": 50},
}

# 中五境
MIDDLE_FIVE_REALMS = {
    6: {"name": "洞府境", "title": "洞府境", "exp_required": 12000, "hp_bonus": 350, "atk_bonus": 80, "def_bonus": 70},
    7: {"name": "观海境", "title": "观海境", "exp_required": 30000, "hp_bonus": 550, "atk_bonus": 130, "def_bonus": 100},
    8: {"name": "龙门境", "title": "龙门境", "exp_required": 80000, "hp_bonus": 850, "atk_bonus": 200, "def_bonus": 150},
    9: {"name": "金丹境", "title": "金丹境", "exp_required": 200000, "hp_bonus": 1300, "atk_bonus": 320, "def_bonus": 220},
    10: {"name": "元婴境", "title": "元婴境", "exp_required": 500000, "hp_bonus": 2000, "atk_bonus": 500, "def_bonus": 350},
}

# 上五境
UPPER_FIVE_REALMS = {
    11: {"name": "玉璞境", "title": "玉璞境", "exp_required": 1200000, "hp_bonus": 3500, "atk_bonus": 800, "def_bonus": 550},
    12: {"name": "仙人境", "title": "仙人境", "exp_required": 3000000, "hp_bonus": 6000, "atk_bonus": 1300, "def_bonus": 900},
    13: {"name": "飞升境", "title": "飞升境", "exp_required": 8000000, "hp_bonus": 10000, "atk_bonus": 2200, "def_bonus": 1500},
    14: {"name": "十四境", "title": "十四境·合道", "exp_required": 25000000, "hp_bonus": 18000, "atk_bonus": 4000, "def_bonus": 2800},
    15: {"name": "十五境", "title": "十五境·斩道", "exp_required": 80000000, "hp_bonus": 35000, "atk_bonus": 8000, "def_bonus": 5500},
}

# ==================== 武道境界系统 ====================
# 炼体三境
MARTIAL_BODY_REALMS = {
    1: {"name": "泥胚境", "title": "泥胚境", "exp_required": 150, "hp_bonus": 30, "atk_bonus": 8, "def_bonus": 5},
    2: {"name": "木胎境", "title": "木胎境", "exp_required": 500, "hp_bonus": 60, "atk_bonus": 15, "def_bonus": 10},
    3: {"name": "水银境", "title": "水银境", "exp_required": 1500, "hp_bonus": 100, "atk_bonus": 25, "def_bonus": 18},
}

# 炼气三境
MARTIAL_QI_REALMS = {
    4: {"name": "英魂境", "title": "英魂境", "exp_required": 4000, "hp_bonus": 180, "atk_bonus": 45, "def_bonus": 30},
    5: {"name": "雄魄境", "title": "雄魄境", "exp_required": 10000, "hp_bonus": 300, "atk_bonus": 75, "def_bonus": 50},
    6: {"name": "武胆境", "title": "武胆境", "exp_required": 25000, "hp_bonus": 500, "atk_bonus": 120, "def_bonus": 80},
}

# 炼神三境
MARTIAL_SPIRIT_REALMS = {
    7: {"name": "金身境", "title": "金身境·小宗师", "exp_required": 70000, "hp_bonus": 800, "atk_bonus": 200, "def_bonus": 130},
    8: {"name": "羽化境", "title": "羽化境·远游", "exp_required": 180000, "hp_bonus": 1300, "atk_bonus": 350, "def_bonus": 220},
    9: {"name": "山巅境", "title": "山巅境·止境大宗师", "exp_required": 500000, "hp_bonus": 2200, "atk_bonus": 600, "def_bonus": 400},
}

# 止境四境
MARTIAL_PEAK_REALMS = {
    10: {"name": "气盛境", "title": "止境·气盛", "exp_required": 1500000, "hp_bonus": 4000, "atk_bonus": 1000, "def_bonus": 700},
    11: {"name": "归真境", "title": "止境·归真", "exp_required": 4000000, "hp_bonus": 7000, "atk_bonus": 1800, "def_bonus": 1200},
    12: {"name": "神到境", "title": "止境·神到", "exp_required": 12000000, "hp_bonus": 12000, "atk_bonus": 3200, "def_bonus": 2200},
    13: {"name": "武神境", "title": "武神境", "exp_required": 40000000, "hp_bonus": 22000, "atk_bonus": 6000, "def_bonus": 4200},
}

# 合并所有境界
CULTIVATION_REALMS = {**LOWER_FIVE_REALMS, **MIDDLE_FIVE_REALMS, **UPPER_FIVE_REALMS}
MARTIAL_REALMS = {**MARTIAL_BODY_REALMS, **MARTIAL_QI_REALMS, **MARTIAL_SPIRIT_REALMS, **MARTIAL_PEAK_REALMS}

# 门派/道统
SECTS = {
    "剑气长城": {"bonus_type": "attack", "bonus_value": 15, "description": "镇守人族边境的剑修圣地", "style": "sword"},
    "落魄山": {"bonus_type": "luck", "bonus_value": 20, "description": "陈平安所创宗门", "style": "balanced"},
    "真武山": {"bonus_type": "defense", "bonus_value": 15, "description": "道门祖庭", "style": "defense"},
    "龙虎山": {"bonus_type": "spirit", "bonus_value": 15, "description": "符箓派圣地", "style": "magic"},
    "神霄城": {"bonus_type": "attack", "bonus_value": 12, "description": "雷法第一城", "style": "thunder"},
    "武当山": {"bonus_type": "defense", "bonus_value": 10, "description": "武道圣地", "style": "martial"},
    "散修": {"bonus_type": "exp", "bonus_value": 10, "description": "无门无派，自由修行", "style": "free"},
}

# 技能定义
SKILLS = {
    # 剑修技能
    "基础剑法": {"type": "melee", "damage": 1.2, "mp_cost": 5, "cooldown": 0.5, "range": 80, "realm_req": 1, "style": "sword", "color": "#00ffff", "quality": "common"},
    "飞剑术": {"type": "ranged", "damage": 1.5, "mp_cost": 15, "cooldown": 1.5, "range": 300, "realm_req": 3, "style": "sword", "color": "#00ffff", "quality": "uncommon"},
    "剑气纵横": {"type": "aoe", "damage": 2.0, "mp_cost": 30, "cooldown": 3, "range": 150, "realm_req": 5, "style": "sword", "color": "#00ffff", "quality": "rare"},
    "一剑霜寒": {"type": "ice", "damage": 2.5, "mp_cost": 50, "cooldown": 5, "range": 400, "realm_req": 8, "style": "sword", "color": "#87ceeb", "quality": "epic"},
    "剑开天门": {"type": "aoe", "damage": 5.0, "mp_cost": 100, "cooldown": 15, "range": 500, "realm_req": 12, "style": "sword", "color": "#ffd700", "quality": "legendary"},
    
    # 武道技能
    "铁拳": {"type": "melee", "damage": 1.3, "mp_cost": 8, "cooldown": 0.8, "range": 60, "realm_req": 1, "style": "martial", "color": "#ff6600", "quality": "common"},
    "崩拳": {"type": "melee", "damage": 1.8, "mp_cost": 20, "cooldown": 2, "range": 80, "realm_req": 4, "style": "martial", "color": "#ff6600", "quality": "uncommon"},
    "金刚掌": {"type": "melee", "damage": 2.2, "mp_cost": 35, "cooldown": 3, "range": 100, "realm_req": 7, "style": "martial", "color": "#ffcc00", "quality": "rare"},
    "降龙伏虎": {"type": "aoe", "damage": 3.0, "mp_cost": 60, "cooldown": 6, "range": 180, "realm_req": 9, "style": "martial", "color": "#ffcc00", "quality": "epic"},
    "武神一击": {"type": "aoe", "damage": 6.0, "mp_cost": 120, "cooldown": 18, "range": 200, "realm_req": 13, "style": "martial", "color": "#ff0000", "quality": "mythic"},
    
    # 法术技能
    "雷符": {"type": "thunder", "damage": 1.4, "mp_cost": 12, "cooldown": 1, "range": 250, "realm_req": 2, "style": "magic", "color": "#9900ff", "quality": "common"},
    "五雷正法": {"type": "thunder", "damage": 2.3, "mp_cost": 40, "cooldown": 4, "range": 200, "realm_req": 6, "style": "magic", "color": "#9900ff", "quality": "rare"},
    "天雷诛邪": {"type": "thunder", "damage": 3.5, "mp_cost": 70, "cooldown": 8, "range": 450, "realm_req": 10, "style": "magic", "color": "#cc00ff", "quality": "legendary"},
    
    # 雷法技能
    "引雷术": {"type": "thunder", "damage": 1.6, "mp_cost": 18, "cooldown": 1.2, "range": 280, "realm_req": 3, "style": "thunder", "color": "#ffff00", "quality": "uncommon"},
    "雷霆万钧": {"type": "thunder", "damage": 2.8, "mp_cost": 55, "cooldown": 5, "range": 220, "realm_req": 8, "style": "thunder", "color": "#ffff00", "quality": "epic"},
    
    # 火法技能
    "烈焰弹": {"type": "fire", "damage": 1.5, "mp_cost": 15, "cooldown": 1, "range": 250, "realm_req": 2, "style": "magic", "color": "#ff4400", "quality": "common"},
    "焚天烈焰": {"type": "fire", "damage": 2.5, "mp_cost": 45, "cooldown": 4, "range": 200, "realm_req": 7, "style": "magic", "color": "#ff6600", "quality": "epic"},
    "九天玄火": {"type": "fire", "damage": 4.0, "mp_cost": 80, "cooldown": 10, "range": 300, "realm_req": 11, "style": "magic", "color": "#ff0000", "quality": "legendary"},
    
    # 冰法技能
    "冰锥术": {"type": "ice", "damage": 1.4, "mp_cost": 12, "cooldown": 1, "range": 220, "realm_req": 2, "style": "magic", "color": "#88ddff", "quality": "common"},
    "寒冰领域": {"type": "ice", "damage": 2.2, "mp_cost": 40, "cooldown": 5, "range": 180, "realm_req": 6, "style": "magic", "color": "#66ccff", "quality": "rare"},
    
    # 通用技能
    "灵气护体": {"type": "buff", "damage": 0, "mp_cost": 25, "cooldown": 10, "range": 0, "realm_req": 3, "style": "all", "effect": "defense", "value": 1.5, "color": "#00ff00", "quality": "uncommon"},
    "疗伤术": {"type": "heal", "damage": 0.3, "mp_cost": 30, "cooldown": 8, "range": 0, "realm_req": 4, "style": "all", "color": "#00ff88", "quality": "rare"},
    "瞬步": {"type": "movement", "damage": 0, "mp_cost": 15, "cooldown": 3, "range": 200, "realm_req": 5, "style": "all", "color": "#ffffff", "quality": "uncommon"},
    "天地同寿": {"type": "heal", "damage": 0.5, "mp_cost": 80, "cooldown": 15, "range": 0, "realm_req": 10, "style": "all", "color": "#00ffaa", "quality": "legendary"},
}


class User(db.Model):
    """用户账号表"""
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(64), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(256), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_login = db.Column(db.DateTime, default=datetime.utcnow)
    
    character = db.relationship('Character', backref='user', uselist=False, cascade='all, delete-orphan')
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }


class Character(db.Model):
    """游戏角色表"""
    __tablename__ = 'characters'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)
    name = db.Column(db.String(32), nullable=False)
    
    # 修行路线：cultivation(练气) 或 martial(武道)
    path = db.Column(db.String(16), default="cultivation")
    realm_level = db.Column(db.Integer, default=1)
    exp = db.Column(db.Integer, default=0)
    sect = db.Column(db.String(32), default="散修")
    
    # 基础属性
    base_hp = db.Column(db.Integer, default=100)
    base_mp = db.Column(db.Integer, default=50)
    base_attack = db.Column(db.Integer, default=10)
    base_defense = db.Column(db.Integer, default=5)
    
    # 当前状态
    current_hp = db.Column(db.Integer, default=100)
    current_mp = db.Column(db.Integer, default=50)
    
    # 货币
    spirit_stones = db.Column(db.Integer, default=100)
    
    # 战斗记录
    battles_won = db.Column(db.Integer, default=0)
    battles_lost = db.Column(db.Integer, default=0)
    
    # 角色外观
    avatar_style = db.Column(db.String(32), default="default")
    
    # 冷却时间
    last_cultivate = db.Column(db.DateTime, default=None)
    last_meditate = db.Column(db.DateTime, default=None)
    last_adventure = db.Column(db.DateTime, default=None)
    
    # 技能数据 (JSON: {"技能名": {"level": 1, "proficiency": 0}})
    skill_data = db.Column(db.Text, default="{}")
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # 关联
    equipment = db.relationship('Equipment', backref='character', lazy='dynamic')
    
    def get_realm_info(self):
        """获取当前境界信息"""
        if self.path == "cultivation":
            return CULTIVATION_REALMS.get(self.realm_level, CULTIVATION_REALMS[1])
        else:
            return MARTIAL_REALMS.get(self.realm_level, MARTIAL_REALMS[1])
    
    def get_max_realm(self):
        """获取当前路线最高境界"""
        if self.path == "cultivation":
            return 15
        else:
            return 13
    
    def calculate_stats(self):
        """计算总属性"""
        realm_info = self.get_realm_info()
        
        # 境界等级倍率 - 等级越高，基础属性越强
        level_mult = 1 + (self.realm_level - 1) * 0.15
        
        stats = {
            'max_hp': int((self.base_hp + realm_info['hp_bonus']) * level_mult),
            'max_mp': int((self.base_mp + int(realm_info['hp_bonus'] * 0.4)) * level_mult),
            'attack': int((self.base_attack + realm_info['atk_bonus']) * level_mult),
            'defense': int((self.base_defense + realm_info['def_bonus']) * level_mult),
        }
        
        # 装备加成
        for equip in self.equipment.filter_by(is_equipped=True):
            stats['attack'] += equip.attack_bonus or 0
            stats['defense'] += equip.defense_bonus or 0
            stats['max_hp'] += equip.hp_bonus or 0
            stats['max_mp'] += equip.mp_bonus or 0
        
        # 门派加成
        sect_info = SECTS.get(self.sect, SECTS["散修"])
        if sect_info['bonus_type'] == 'attack':
            stats['attack'] += sect_info['bonus_value']
        elif sect_info['bonus_type'] == 'defense':
            stats['defense'] += sect_info['bonus_value']
        
        return stats
    
    def can_breakthrough(self):
        """是否可以突破"""
        realm_info = self.get_realm_info()
        return self.exp >= realm_info['exp_required'] and self.realm_level < self.get_max_realm()
    
    def get_skill_data(self):
        """获取技能数据"""
        try:
            return json.loads(self.skill_data or "{}")
        except:
            return {}
    
    def set_skill_data(self, data):
        """设置技能数据"""
        self.skill_data = json.dumps(data)
    
    def learn_skill(self, skill_name):
        """学习新技能"""
        if skill_name not in SKILLS:
            return False
        data = self.get_skill_data()
        if skill_name not in data:
            data[skill_name] = {"level": 1, "proficiency": 0}
            self.set_skill_data(data)
            return True
        return False
    
    def add_skill_proficiency(self, skill_name, amount):
        """增加技能熟练度"""
        data = self.get_skill_data()
        if skill_name not in data:
            data[skill_name] = {"level": 1, "proficiency": 0}
        
        skill = data[skill_name]
        skill['proficiency'] += amount
        current_level = skill['level']
        
        # 检查是否可以升级
        if current_level < 5:
            required = SKILL_UPGRADE_REQ.get(current_level + 1, 99999)
            if skill['proficiency'] >= required:
                skill['level'] += 1
                self.set_skill_data(data)
                return True, skill['level']
        
        self.set_skill_data(data)
        return False, current_level
    
    def get_cooldown(self, action_type):
        """获取冷却剩余时间（秒）"""
        cooldowns = {
            'cultivate': (self.last_cultivate, 5),
            'meditate': (self.last_meditate, 120),
            'adventure': (self.last_adventure, 30),
        }
        if action_type not in cooldowns:
            return 0
        last_time, cd_seconds = cooldowns[action_type]
        if not last_time:
            return 0
        elapsed = (datetime.utcnow() - last_time).total_seconds()
        return max(0, cd_seconds - elapsed)
    
    def get_available_skills(self):
        """获取可用技能（带等级）"""
        sect_info = SECTS.get(self.sect, SECTS["散修"])
        sect_style = sect_info['style']
        skill_data = self.get_skill_data()
        
        available = []
        for name, skill in SKILLS.items():
            if skill['realm_req'] <= self.realm_level:
                if skill['style'] == 'all' or skill['style'] == sect_style or sect_style in ['balanced', 'free']:
                    player_skill = skill_data.get(name, {"level": 1, "proficiency": 0})
                    level = player_skill['level']
                    level_bonus = SKILL_LEVEL_BONUS.get(level, SKILL_LEVEL_BONUS[1])
                    
                    available.append({
                        "name": name,
                        "level": level,
                        "proficiency": player_skill['proficiency'],
                        "next_req": SKILL_UPGRADE_REQ.get(level + 1, 0) if level < 5 else 0,
                        "damage": skill['damage'] * level_bonus['damage_mult'],
                        "effect_scale": level_bonus['effect_scale'],
                        **skill
                    })
        
        return available
    
    def to_dict(self):
        realm_info = self.get_realm_info()
        stats = self.calculate_stats()
        
        return {
            'id': self.id,
            'name': self.name,
            'path': self.path,
            'path_name': '练气' if self.path == 'cultivation' else '武道',
            'realm_level': self.realm_level,
            'realm_name': realm_info['name'],
            'realm_title': realm_info['title'],
            'exp': self.exp,
            'exp_required': realm_info['exp_required'],
            'sect': self.sect,
            'current_hp': self.current_hp,
            'current_mp': self.current_mp,
            'hp': self.current_hp,
            'mp': self.current_mp,
            'max_hp': stats['max_hp'],
            'max_mp': stats['max_mp'],
            'attack': stats['attack'],
            'defense': stats['defense'],
            'spirit': 10 + self.realm_level * 3,
            'luck': 10 + (self.spirit_stones // 100),
            'spirit_stones': self.spirit_stones,
            'battles_won': self.battles_won,
            'battles_lost': self.battles_lost,
            'can_breakthrough': self.can_breakthrough(),
            'avatar_style': self.avatar_style,
            'skills': self.get_available_skills(),
            'cooldowns': {
                'cultivate': self.get_cooldown('cultivate'),
                'meditate': self.get_cooldown('meditate'),
                'adventure': self.get_cooldown('adventure'),
            }
        }


class Equipment(db.Model):
    """装备表"""
    __tablename__ = 'equipment'
    
    id = db.Column(db.Integer, primary_key=True)
    character_id = db.Column(db.Integer, db.ForeignKey('characters.id'), nullable=False)
    
    name = db.Column(db.String(64), nullable=False)
    type = db.Column(db.String(32), nullable=False)
    quality = db.Column(db.String(32), default="普通")
    level = db.Column(db.Integer, default=1)
    
    attack_bonus = db.Column(db.Integer, default=0)
    defense_bonus = db.Column(db.Integer, default=0)
    hp_bonus = db.Column(db.Integer, default=0)
    mp_bonus = db.Column(db.Integer, default=0)
    
    is_equipped = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'type': self.type,
            'quality': self.quality,
            'quality_color': QUALITY_COLORS.get(self.quality, "#9d9d9d"),
            'level': self.level,
            'attack_bonus': self.attack_bonus,
            'defense_bonus': self.defense_bonus,
            'hp_bonus': self.hp_bonus,
            'mp_bonus': self.mp_bonus,
            'is_equipped': self.is_equipped,
        }


def init_db(app):
    """初始化数据库"""
    db.init_app(app)
    with app.app_context():
        db.create_all()
