from fastapi import FastAPI, Depends, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, desc, asc
from datetime import datetime
from typing import List, Optional
import uuid

from .database import engine, get_db, Base
from . import models, schemas

# Initialize database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Digital Alpha Credit Card & Rewards Dashboard API",
    description="Backend API for credit card transaction list, rewards redemption, and analytics.",
    version="1.0.0"
)

# CORS middleware config to allow Next.js frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local assignment testing, allow all
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Helper to initialize User Balance if it doesn't exist
def get_user_balance_record(db: Session) -> models.UserBalance:
    balance = db.query(models.UserBalance).first()
    if not balance:
        balance = models.UserBalance(coin_balance=5000)  # Give 5000 welcome coins for testing
        db.add(balance)
        db.commit()
        db.refresh(balance)
    return balance

# Apply same filters for both transactions and charts
def apply_transaction_filters(query, 
                              categories: Optional[List[str]] = None,
                              start_date: Optional[datetime] = None,
                              end_date: Optional[datetime] = None,
                              min_amount: Optional[float] = None,
                              max_amount: Optional[float] = None,
                              status: Optional[str] = None,
                              search: Optional[str] = None):
    if categories:
        query = query.filter(models.Transaction.category.in_(categories))
    if start_date:
        query = query.filter(models.Transaction.date >= start_date)
    if end_date:
        query = query.filter(models.Transaction.date <= end_date)
    if min_amount is not None:
        query = query.filter(models.Transaction.amount >= min_amount)
    if max_amount is not None:
        query = query.filter(models.Transaction.amount <= max_amount)
    if status:
        query = query.filter(models.Transaction.status == status)
    if search:
        query = query.filter(models.Transaction.merchant.ilike(f"%{search}%"))
    return query

@app.get("/api/transactions", response_model=schemas.TransactionListResponse)
def get_transactions(
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=100),
    category: Optional[List[str]] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    min_amount: Optional[float] = Query(None),
    max_amount: Optional[float] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("date"),
    sort_order: str = Query("desc"),
    db: Session = Depends(get_db)
):
    # Initialize query
    query = db.query(models.Transaction)
    
    # Apply filters
    query = apply_transaction_filters(
        query, category, start_date, end_date, min_amount, max_amount, status, search
    )
    
    # Total count
    total = query.count()
    
    # Sorting
    sort_column = getattr(models.Transaction, sort_by, models.Transaction.date)
    if sort_order == "desc":
        query = query.order_by(desc(sort_column))
    else:
        query = query.order_by(asc(sort_column))
        
    # Pagination
    offset = (page - 1) * limit
    items = query.offset(offset).limit(limit).all()
    
    pages = (total + limit - 1) // limit
    
    return {
        "total": total,
        "page": page,
        "pages": pages,
        "limit": limit,
        "items": items
    }

@app.get("/api/balance", response_model=schemas.BalanceResponse)
def get_balance(db: Session = Depends(get_db)):
    balance = get_user_balance_record(db)
    return {"coin_balance": balance.coin_balance}

@app.get("/api/rewards", response_model=List[schemas.RewardResponse])
def get_rewards(db: Session = Depends(get_db)):
    rewards = db.query(models.Reward).all()
    # If table is empty, return default seeds in-memory so frontend always displays something
    if not rewards:
        return [
            {"id": "rew_1", "name": "Amazon Voucher", "cost": 1000, "description": "₹100 Amazon Gift Voucher", "category": "Voucher"},
            {"id": "rew_2", "name": "Swiggy Voucher", "cost": 2000, "description": "₹250 Swiggy Food Coupon", "category": "Voucher"},
            {"id": "rew_3", "name": "₹500 Cashback", "cost": 4500, "description": "Cashback credited to your next statement", "category": "Cashback"},
            {"id": "rew_4", "name": "Starbucks Coffee", "cost": 1200, "description": "Free Tall Beverage at any Starbucks outlet", "category": "Voucher"},
            {"id": "rew_5", "name": "BookMyShow Ticket", "cost": 1500, "description": "₹150 Movie Ticket Discount Voucher", "category": "Voucher"},
            {"id": "rew_6", "name": "Fitbit Smartwatch", "cost": 15000, "description": "Digital Alpha Exclusive Smartwatch Reward", "category": "Merchandise"}
        ]
    return rewards

@app.post("/api/redeem", response_model=schemas.RedeemResponse)
def redeem_reward(payload: schemas.RedeemRequest, db: Session = Depends(get_db)):
    reward = db.query(models.Reward).filter(models.Reward.id == payload.reward_id).first()
    
    # Handle reward not found in DB (fallback check for seeded rewards)
    if not reward:
        defaults = {
            "rew_1": ("Amazon Voucher", 1000),
            "rew_2": ("Swiggy Voucher", 2000),
            "rew_3": ("₹500 Cashback", 4500),
            "rew_4": ("Starbucks Coffee", 1200),
            "rew_5": ("BookMyShow Ticket", 1500),
            "rew_6": ("Fitbit Smartwatch", 15000),
        }
        if payload.reward_id in defaults:
            name, cost = defaults[payload.reward_id]
            reward = models.Reward(id=payload.reward_id, name=name, cost=cost, description="", category="")
        else:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, 
                detail="Reward not found in catalog."
            )
            
    balance = get_user_balance_record(db)
    
    if balance.coin_balance < reward.cost:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Insufficient coin balance to redeem this reward."
        )
        
    # Transaction isolation block
    try:
        # Deduct balance
        balance.coin_balance -= reward.cost
        
        # Log redemption
        redemption = models.Redemption(
            reward_id=reward.id,
            coins_spent=reward.cost,
            status="success"
        )
        db.add(redemption)
        db.commit()
        db.refresh(redemption)
        db.refresh(balance)
        
        return {
            "success": True,
            "message": f"Successfully redeemed {reward.name}!",
            "new_balance": balance.coin_balance,
            "redemption_id": redemption.id
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Redemption transaction failed: {str(e)}. Balance rolled back."
        )

@app.post("/api/pay-bill", response_model=schemas.BillPayResponse)
def pay_bill(payload: schemas.BillPayRequest, db: Session = Depends(get_db)):
    balance = get_user_balance_record(db)
    
    # Calculate coins earned: 1 coin per 100 spent, cap per transaction at 1000
    coins_earned = min(int(payload.amount // 100), 1000)
    
    try:
        # Create a transaction record representing this bill payment
        txn_id = f"txn_{str(uuid.uuid4())[:8]}"
        new_txn = models.Transaction(
            id=txn_id,
            date=datetime.utcnow(),
            merchant=payload.merchant,
            amount=payload.amount,
            category="Bills",
            status="success",
            payment_method="NetBanking",
            description=f"Paid credit card bill at {payload.merchant}. Earned {coins_earned} coins."
        )
        
        # Add to transaction and update coin balance
        db.add(new_txn)
        balance.coin_balance += coins_earned
        
        db.commit()
        db.refresh(balance)
        
        return {
            "success": True,
            "message": f"Credit Card Bill Payment of ₹{payload.amount} successful!",
            "transaction_id": txn_id,
            "coins_earned": coins_earned,
            "new_balance": balance.coin_balance
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Bill payment failed: {str(e)}."
        )

# --- Spend Analytics Endpoints (Two-way cross-filtering) ---

@app.get("/api/analytics/category-spend")
def get_category_spend(
    category: Optional[List[str]] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    min_amount: Optional[float] = Query(None),
    max_amount: Optional[float] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(
        models.Transaction.category,
        func.sum(models.Transaction.amount).label("total_amount")
    ).filter(models.Transaction.status == "success")  # only count successful spend
    
    query = apply_transaction_filters(
        query, category, start_date, end_date, min_amount, max_amount, status, search
    )
    
    results = query.group_by(models.Transaction.category).all()
    
    total_spend = sum(r[1] for r in results) or 1
    
    return [
        {
            "category": r[0],
            "amount": round(r[1], 2),
            "percentage": round((r[1] / total_spend) * 100, 2)
        }
        for r in results
    ]

@app.get("/api/analytics/monthly-trend")
def get_monthly_trend(
    category: Optional[List[str]] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    min_amount: Optional[float] = Query(None),
    max_amount: Optional[float] = Query(None),
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    # Depending on DB dialect, formatting date is different
    # To support both SQLite (testing) and PostgreSQL (grading), we'll do formatting logic
    db_type = db.bind.dialect.name
    
    if db_type == "postgresql":
        date_group = func.to_char(models.Transaction.date, "YYYY-MM")
    else:
        # SQLite format
        date_group = func.strftime("%Y-%m", models.Transaction.date)
        
    query = db.query(
        date_group.label("month"),
        func.sum(models.Transaction.amount).label("total_amount"),
        func.count(models.Transaction.id).label("count")
    ).filter(models.Transaction.status == "success")
    
    query = apply_transaction_filters(
        query, category, start_date, end_date, min_amount, max_amount, status, search
    )
    
    results = query.group_by(date_group).order_by(asc(date_group)).all()
    
    return [
        {
            "month": r[0],
            "amount": round(r[1], 2),
            "count": r[2]
        }
        for r in results if r[0] is not None
    ]
