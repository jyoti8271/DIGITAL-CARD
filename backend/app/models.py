from sqlalchemy import Column, String, Float, Integer, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(String, primary_key=True, index=True)
    date = Column(DateTime, default=datetime.utcnow, index=True)
    merchant = Column(String, index=True)
    amount = Column(Float, nullable=False)
    category = Column(String, index=True)
    status = Column(String, default="success", index=True)
    payment_method = Column(String, default="Credit Card")
    description = Column(String)

class UserBalance(Base):
    __tablename__ = "user_balance"

    id = Column(Integer, primary_key=True, index=True)
    coin_balance = Column(Integer, default=0, nullable=False)

class Reward(Base):
    __tablename__ = "rewards"

    id = Column(String, primary_key=True, index=True)
    name = Column(String, nullable=False)
    cost = Column(Integer, nullable=False)
    description = Column(String)
    category = Column(String)  # Voucher, Cashback, Merch, Travel

    redemptions = relationship("Redemption", back_populates="reward")

class Redemption(Base):
    __tablename__ = "redemptions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    reward_id = Column(String, ForeignKey("rewards.id"), nullable=False)
    redeemed_at = Column(DateTime, default=datetime.utcnow)
    coins_spent = Column(Integer, nullable=False)
    status = Column(String, default="success")  # success, rolled_back

    reward = relationship("Reward", back_populates="redemptions")
