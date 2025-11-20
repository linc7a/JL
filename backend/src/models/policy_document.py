from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from backend.src.models import Base
from datetime import datetime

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