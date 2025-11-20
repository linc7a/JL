from sqlalchemy import Column, Integer, DateTime, String, ForeignKey
from sqlalchemy.orm import relationship
from backend.src.models import Base
from datetime import datetime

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