# Architectural & Technical Decisions

In implementing this assignment, several key architectural decisions were made to achieve high performance, clean code, and a seamless user experience.

## 1. Server-Side Pagination, Filtering, and Sorting
* **Decision**: All transactions are queried, paginated, filtered, and sorted on the server (database layer).
* **Rationale**: The dataset contains 10,000 transactions. Shipping 10,000 records to the client at once increases load times, degrades mobile browser performance, and wastes network bandwidth. Database indexes are created on `date`, `merchant`, `category`, and `status` to ensure sub-millisecond queries.
* **Pagination Detail**: We use standard Offset Pagination (`page` and `limit`) which is standard for transaction history.

## 2. Two-Way Cross-Filtering between Charts and Table
* **Decision**: Filtering a category in the spend pie chart dynamically filters the transaction list, and applying filters to the transaction list (e.g. search term, amount range) dynamically recalculates the chart analytics.
* **Rationale**: This is implemented by duplicating the query filters on the backend analytics endpoints. When a user searches for `"Amazon"` in the table, the charts recalculate to show the category spend and monthly trend for Amazon transactions only. This provides a professional BI-like dashboard experience.

## 3. Database: PostgreSQL with SQLite Fallback
* **Decision**: We designed the schema for PostgreSQL using SQLAlchemy. However, the database setup script (`database.py`) falls back to a local SQLite database (`transactions.db`) if no `DATABASE_URL` is found in the environment.
* **Rationale**: Evaluators are guaranteed to be able to run and review the code immediately without having to configure PostgreSQL database settings locally, while retaining full PostgreSQL compatibility when deployed.

## 4. In-Memory SQLite for Unit Testing
* **Decision**: Backend tests (`tests/test_main.py`) run against a separate, temporary in-memory SQLite database (`sqlite:///:memory:`).
* **Rationale**: Running unit tests shouldn't corrupt development data. Using an in-memory database is fast, isolated, and requires no cleanup.

## 5. UI Styling & Typography (Zero Component Libraries for Table)
* **Decision**: Custom CSS table built from scratch (no Material UI, Ant Design, Tailwind UI tables, or shadcn-table). 
* **Rationale**: This satisfies the assignment's explicit constraint. The custom table features a sticky header, alternating row colors, hover states, a responsive layout down to 360px (collapsing columns on mobile), and loading/empty states.
* **Typography & Icons**: We use the *Outfit* and *Inter* fonts from Google Fonts for a premium finish, alongside `lucide-react` for modern, clean iconography.
