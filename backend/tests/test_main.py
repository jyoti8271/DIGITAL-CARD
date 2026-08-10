import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
import sys
import os

# Adjust sys.path to include root backend directory
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.database import Base, get_db
from app.main import app
from app import models

# In-memory SQLite database for testing
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Override get_db dependency in app
def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

app.dependency_overrides[get_db] = override_get_db

client = TestClient(app)

@pytest.fixture(autouse=True)
def setup_db():
    # Recreate tables before each test
    Base.metadata.create_all(bind=engine)
    
    # Initialize some mock data for tests
    db = TestingSessionLocal()
    
    # Seed user balance (5000 coins)
    user_balance = models.UserBalance(coin_balance=5000)
    db.add(user_balance)
    
    # Seed a few rewards
    rewards = [
        models.Reward(id="rew_1", name="Amazon Voucher", cost=1000, description="₹100 Amazon Gift Voucher", category="Voucher"),
        models.Reward(id="rew_2", name="Swiggy Voucher", cost=2000, description="₹250 Swiggy Food Coupon", category="Voucher"),
    ]
    db.add_all(rewards)
    
    # Seed a transaction
    txn = models.Transaction(
        id="txn_test_1",
        merchant="Starbucks",
        amount=450.0,
        category="Food",
        status="success",
        payment_method="Credit Card",
        description="Coffee at Starbucks"
    )
    db.add(txn)
    
    db.commit()
    db.close()
    
    yield
    
    Base.metadata.drop_all(bind=engine)

def test_get_balance():
    response = client.get("/api/balance")
    assert response.status_code == 200
    assert response.json() == {"coin_balance": 5000}

def test_get_rewards():
    response = client.get("/api/rewards")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 2
    assert data[0]["id"] == "rew_1"

def test_get_transactions():
    response = client.get("/api/transactions")
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert data["items"][0]["merchant"] == "Starbucks"

def test_redeem_reward_success():
    # Cost is 1000 coins
    response = client.post("/api/redeem", json={"reward_id": "rew_1"})
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["new_balance"] == 4000
    
    # Check that balance was updated in DB
    balance_resp = client.get("/api/balance")
    assert balance_resp.json() == {"coin_balance": 4000}

def test_redeem_reward_insufficient_balance():
    # Set balance to 500
    db = TestingSessionLocal()
    balance = db.query(models.UserBalance).first()
    balance.coin_balance = 500
    db.commit()
    db.close()
    
    # Try redeeming a 1000 cost reward
    response = client.post("/api/redeem", json={"reward_id": "rew_1"})
    assert response.status_code == 400
    assert "Insufficient coin balance" in response.json()["detail"]

def test_redeem_reward_not_found():
    response = client.post("/api/redeem", json={"reward_id": "non_existent"})
    assert response.status_code == 404
    assert "Reward not found" in response.json()["detail"]

def test_pay_bill_earns_coins():
    # Pay ₹15,500. This should earn 15,500 // 100 = 155 coins
    response = client.post("/api/pay-bill", json={"amount": 15500.0, "merchant": "HDFC Credit Card"})
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["coins_earned"] == 155
    assert data["new_balance"] == 5155
    
    # Verify new balance is persisted
    balance_resp = client.get("/api/balance")
    assert balance_resp.json() == {"coin_balance": 5155}

def test_pay_bill_earns_coins_capped():
    # Pay ₹250,000. Under 1 coin per 100 limit, it should be 2500 coins. But capped at 1000.
    response = client.post("/api/pay-bill", json={"amount": 250000.0, "merchant": "SBI Card"})
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["coins_earned"] == 1000
    assert data["new_balance"] == 6000
