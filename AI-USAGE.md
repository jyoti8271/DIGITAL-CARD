# AI Tools Usage Log

This document details the usage of AI assistants during the development of this project, including what tools were used and examples of AI code that was corrected or discarded.

## 1. Tools Used
* **Antigravity (Google Gemini 3.5 Flash)**: Used for scaffolding codebase, generating realistic mock datasets, structuring Tailwind utility styles, and writing initial boilerplate for FastAPI routes.

## 2. Examples of Discarded or Corrected AI Output

### Example 1: Pydantic v1 vs v2 Deprecated Config
* **Initial AI Output**:
  ```python
  class TransactionResponse(BaseModel):
      id: str
      amount: float
      # ... other fields
      
      class Config:
          orm_mode = True  # Suggested by AI
  ```
* **Why it was fixed**: We are using Pydantic v2 (specified as `pydantic==2.6.4` in `requirements.txt`). In Pydantic v2, `orm_mode = True` is deprecated and replaced by `from_attributes = True`. Leaving it as `orm_mode` would print deprecation warnings or fail in strict validation schemas.
* **Correction**: Changed to `from_attributes = True`.

### Example 2: Database Dialect Compatibility for Date Formatting
* **Initial AI Output**:
  For the monthly spend trend endpoint, the AI generated a PostgreSQL-only query:
  ```python
  query = db.query(
      func.to_char(models.Transaction.date, "YYYY-MM").label("month"),
      func.sum(models.Transaction.amount)
  ).group_by("month")
  ```
* **Why it was fixed**: When running locally without PostgreSQL (using the SQLite fallback) or running the test suite (which runs on SQLite in-memory), this query fails with a `"no such function: to_char"` error since `to_char` is a PostgreSQL-specific function.
* **Correction**: We added dialect inspection to check whether the active connection is SQLite or PostgreSQL:
  ```python
  db_type = db.bind.dialect.name
  if db_type == "postgresql":
      date_group = func.to_char(models.Transaction.date, "YYYY-MM")
  else:
      date_group = func.strftime("%Y-%m", models.Transaction.date)
  ```
  This ensures the application runs perfectly out-of-the-box in local development with SQLite while running fully on PostgreSQL in production.
