import json
import random
from datetime import datetime, timedelta

def generate_mock_transactions():
    merchants = {
        "Food": ["Swiggy", "Zomato", "Starbucks", "Dominos", "McDonalds", "Blinkit", "Instamart"],
        "Shopping": ["Amazon", "Flipkart", "Myntra", "Zara", "H&M", "Decathlon", "Reliance Digital"],
        "Travel": ["Uber", "Ola", "MakeMyTrip", "Indigo", "IRCTC", "Airbnb", "Redbus"],
        "Entertainment": ["Netflix", "Spotify", "BookMyShow", "Hotstar", "Prime Video", "PVR Cinemas"],
        "Utilities": ["Airtel", "Jio", "Tata Play", "BESCOM", "Indane Gas"],
        "Bills": ["HDFC Credit Card", "ICICI Bank Bill", "SBI Card Payment", "Amex Payment"],
        "Others": ["Local Kirana", "Pharmacy", "Pet Store", "Laundry Service", "Gym Membership"]
    }

    statuses = ["success", "success", "success", "success", "success", "pending", "failed"]
    
    start_date = datetime.now() - timedelta(days=365)
    
    transactions = []
    
    for i in range(1, 10001):
        category = random.choice(list(merchants.keys()))
        merchant = random.choice(merchants[category])
        
        # Define realistic amounts based on category
        if category == "Food":
            amount = round(random.uniform(100, 2500), 2)
        elif category == "Shopping":
            amount = round(random.uniform(500, 45000), 2)
        elif category == "Travel":
            amount = round(random.uniform(150, 15000), 2)
        elif category == "Entertainment":
            amount = round(random.uniform(199, 1500), 2)
        elif category == "Utilities":
            amount = round(random.uniform(300, 6000), 2)
        elif category == "Bills":
            amount = round(random.uniform(5000, 80000), 2)
        else:
            amount = round(random.uniform(50, 5000), 2)
            
        status = random.choice(statuses)
        # Ensure older transactions are not pending
        days_ago = random.randint(0, 365)
        txn_date = start_date + timedelta(days=days_ago, hours=random.randint(0, 23), minutes=random.randint(0, 59))
        
        if days_ago < 350 and status == "pending":
            status = "success"
            
        transactions.append({
            "id": f"txn_{i:05d}",
            "date": txn_date.isoformat() + "Z",
            "merchant": merchant,
            "amount": amount,
            "category": category,
            "status": status,
            "payment_method": "Credit Card",
            "description": f"Transaction at {merchant} for {category}"
        })
        
    # Sort transactions by date descending (standard financial view)
    transactions.sort(key=lambda x: x["date"], reverse=True)
    
    with open("transactions.json", "w") as f:
        json.dump(transactions, f, indent=2)
        
    print("Successfully generated 10,000 transactions and saved to transactions.json!")

if __name__ == "__main__":
    generate_mock_transactions()
