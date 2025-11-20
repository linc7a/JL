from sqlalchemy import Column, Integer, String, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime

Base = declarative_base()

class User(Base):
    __tablename__ = 'users'
    
    id = Column(Integer, primary_key=True)
    username = Column(String(80), unique=True, nullable=False)
    email = Column(String(120), unique=True, nullable=False)
    hashed_password = Column(String(128), nullable=False)
    role_id = Column(Integer, ForeignKey('roles.id'), nullable=False)
    group_id = Column(Integer, nullable=False)  # For multi-tenancy
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    role = relationship("Role", back_populates="users")

class Role(Base):
    __tablename__ = 'roles'
    
    id = Column(Integer, primary_key=True)
    name = Column(String(50), unique=True, nullable=False)
    description = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    users = relationship("User", back_populates="role")

class EmissionData(Base):
    __tablename__ = 'emission_data'
    
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    group_id = Column(Integer, nullable=False)  # For multi-tenancy
    date = Column(DateTime, nullable=False)
    emission_value = Column(Integer, nullable=False)  # in tons CO2e
    file_name = Column(String(255))
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User")

class Policy(Base):
    __tablename__ = 'policies'
    
    id = Column(Integer, primary_key=True)
    url = Column(String(500), unique=True, nullable=False)
    name = Column(String(255), nullable=False)
    last_crawled = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class PolicyDocument(Base):
    __tablename__ = 'policy_docs'
    
    id = Column(Integer, primary_key=True)
    policy_id = Column(Integer, ForeignKey('policies.id'))
    file_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    group_id = Column(Integer, nullable=False)  # For multi-tenancy
    vector_id = Column(String(100))  # ID in vector database
    created_at = Column(DateTime, default=datetime.utcnow)
    
    policy = relationship("Policy")

class ChatHistory(Base):
    __tablename__ = 'history_chat'
    
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey('users.id'), nullable=False)
    message = Column(Text, nullable=False)
    response = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    user = relationship("User")

class AuditLog(Base):
    __tablename__ = 'audit_log'
    
    id = Column(Integer, primary_key=True)
    operator = Column(String(120), nullable=False)  # User who performed the action
    action = Column(String(100), nullable=False)   # Action performed
    target = Column(String(255), nullable=False)   # Target of the action
    ip = Column(String(45))                        # IP address
    ua = Column(Text)                              # User agent
    timestamp = Column(DateTime, default=datetime.utcnow)