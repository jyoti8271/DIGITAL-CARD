import os
import json
from datetime import datetime
from app.database import engine, SessionLocal, Base
from app import models

def seed_database():
    print("Connecting to database and dropping existing tables...")
    Base.metadata.drop_all(bind=engine)
    
    print("Creating tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # 1. Seed Rewards Catalog
        print("Seeding rewards catalogue...")
        rewards = [
            models.Reward(id="rew_1", name="Amazon Voucher", cost=1000, description="₹100 Amazon Gift Voucher", category="Voucher"),
            models.Reward(id="rew_2", name="Swiggy Voucher", cost=2000, description="₹250 Swiggy Food Coupon", category="Voucher"),
            models.Reward(id="rew_3", name="₹500 Cashback", cost=4500, description="Cashback credited to your next statement", category="Cashback"),
            models.Reward(id="rew_4", name="Starbucks Coffee", cost=1200, description="Free Tall Beverage at any Starbucks outlet", category="Voucher"),
            models.Reward(id="rew_5", name="BookMyShow Ticket", cost=1500, description="₹150 Movie Ticket Discount Voucher", category="Voucher"),
            models.Reward(id="rew_6", name="Fitbit Smartwatch", cost=15000, description="Digital Alpha Exclusive Smartwatch Reward", category="Merchandise")
        ]
        db.add_all(rewards)
        
        # 2. Seed User Balance
        print("Seeding default user coin balance...")
        balance = models.UserBalance(coin_balance=5000)
        db.add(balance)
        
        # 3. Seed Transactions
        json_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "transactions.json")
        if not os.path.exists(json_path):
            print(f"Error: transactions.json not found at {json_path}")
            return
            
        print(f"Reading transactions from {json_path}...")
        with open(json_path, "r") as f:
            txns_data = json.load(f)
            
        print(f"Seeding {len(txns_data)} transactions...")
        
        # Bulk prepare list of models
        db_txns = []
        for index, item in enumerate(txns_data):
            # Parse datetime string from JSON
            date_str = item["date"].replace("Z", "")
            try:
                date_val = datetime.fromisoformat(date_str)
            except ValueError:
                date_val = datetime.utcnow()
                
            db_txns.append(
                models.Transaction(
                    id=item["id"],
                    date=date_val,
                    merchant=item["merchant"],
                    amount=item["amount"],
                    category=item["category"],
                    status=item["status"],
                    payment_method=item["payment_method"],
                    description=item.get("description", "")
                )
            )
            
            # Commit in batches of 2000 to avoid memory overflow
            if len(db_txns) >= 2000:
                db.add_all(db_txns)
                db.flush()
                db_txns = []
                print(f"Seeded {index + 1} of {len(txns_data)}...")
                
        # Final batch
        if db_txns:
            db.add_all(db_txns)
            
        db.commit()
        print("Database seeding completed successfully!")
        
    except Exception as e:
        db.rollback()
        print(f"An error occurred during database seeding: {str(e)}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
