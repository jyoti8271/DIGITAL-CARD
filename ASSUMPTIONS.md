# Product Assumptions & Decisions

In building the Credit Card & Rewards Dashboard, several product assumptions were made where the assignment brief left decisions open:

## 1. Credit Card Bill Payment & Coin Earning
* **Assumption**: Users earn coins on successful bill payments rather than everyday spending transactions (everyday spending is what accrues the bill).
* **Payment Flow**: We added a **"Pay Credit Card Bill"** simulator on the dashboard. When the user simulates a payment (e.g., paying ₹15,500 towards their card bill):
  * A new transaction record of category `"Bills"` and merchant `"HDFC Credit Card"` (or chosen issuer) is created with status `"success"`.
  * The user earns coins at a rate of **1 coin per ₹100 spent** (capped at **1,000 coins** per transaction). For ₹15,500, they earn 155 coins.
  * Their coin balance is updated instantly.

## 2. Default User and Welcome Coins
* **Assumption**: The application is a single-user prototype.
* **Welcome Balance**: To let evaluators test the redemption flow immediately without making a payment first, the database is seeded with a default starting balance of **5,000 coins**.

## 3. Rewards Catalogue
* **Assumption**: We designed a catalog of 6 rewards across different categories:
  1. **Amazon Voucher** (Cost: 1,000 coins) - ₹100 Amazon Gift Voucher (Category: Voucher)
  2. **Swiggy Voucher** (Cost: 2,000 coins) - ₹250 Swiggy Food Coupon (Category: Voucher)
  3. **₹500 Cashback** (Cost: 4,500 coins) - Statement credit (Category: Cashback)
  4. **Starbucks Coffee** (Cost: 1,200 coins) - Free Tall Beverage (Category: Voucher)
  5. **BookMyShow Ticket** (Cost: 1,500 coins) - ₹150 Movie Ticket Discount (Category: Voucher)
  6. **Fitbit Smartwatch** (Cost: 15,000 coins) - Digital Alpha Exclusive Smartwatch (Category: Merchandise)

## 4. Transaction Types and Categories
* **Assumption**: Transactions in the historical dataset represent everyday credit card purchases. They are divided into 7 categories: `Food`, `Shopping`, `Travel`, `Entertainment`, `Utilities`, `Bills`, and `Others`.
* **Statuses**: Transactions can have statuses `success`, `pending`, or `failed`. Only `success` transactions are factored into the spend analytics charts to ensure accurate accounting.
