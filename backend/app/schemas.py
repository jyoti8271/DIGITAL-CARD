from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Optional

class TransactionBase(BaseModel):
    id: str
    date: datetime
    merchant: str
    amount: float
    category: str
    status: str
    payment_method: str
    description: Optional[str] = None

    class Config:
        from_attributes = True

class TransactionResponse(TransactionBase):
    pass

class TransactionListResponse(BaseModel):
    total: int
    page: int
    pages: int
    limit: int
    items: List[TransactionResponse]

class BalanceResponse(BaseModel):
    coin_balance: int

class RewardResponse(BaseModel):
    id: str
    name: str
    cost: int
    description: str
    category: str

    class Config:
        from_attributes = True

class RedeemRequest(BaseModel):
    reward_id: str

class RedeemResponse(BaseModel):
    success: bool
    message: str
    new_balance: int
    redemption_id: Optional[int] = None

class BillPayRequest(BaseModel):
    amount: float = Field(..., gt=0, description="Amount paid towards credit card bill")
    merchant: str = Field("Credit Card Payment", description="Credit card issuer bank name")

class BillPayResponse(BaseModel):
    success: bool
    message: str
    transaction_id: str
    coins_earned: int
    new_balance: int
