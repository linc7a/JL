"""
剑来修仙游戏 - 配置文件
"""
import os

class Config:
    """基础配置"""
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'jianlai-xiuxian-secret-key-2024'
    
    # TiDB 数据库配置
    # 如果没有配置TiDB，使用SQLite作为fallback
    TIDB_HOST = os.environ.get('TIDB_HOST', 'localhost')
    TIDB_PORT = os.environ.get('TIDB_PORT', '4000')
    TIDB_USER = os.environ.get('TIDB_USER', 'root')
    TIDB_PASSWORD = os.environ.get('TIDB_PASSWORD', '')
    TIDB_DATABASE = os.environ.get('TIDB_DATABASE', 'jianlai_game')
    
    # 使用TiDB连接字符串
    if os.environ.get('USE_TIDB', 'false').lower() == 'true':
        SQLALCHEMY_DATABASE_URI = (
            f"mysql+pymysql://{TIDB_USER}:{TIDB_PASSWORD}@"
            f"{TIDB_HOST}:{TIDB_PORT}/{TIDB_DATABASE}?charset=utf8mb4"
        )
    else:
        # 默认使用SQLite方便本地开发
        SQLALCHEMY_DATABASE_URI = 'sqlite:///jianlai_game.db'
    
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # 游戏配置
    GAME_NAME = "剑来·修仙录"
    VERSION = "1.0.0"


class DevelopmentConfig(Config):
    """开发环境配置"""
    DEBUG = True


class ProductionConfig(Config):
    """生产环境配置"""
    DEBUG = False


config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}
