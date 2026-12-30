"""Synthetic demo documents only. Identifiers and contacts are obviously fake."""

from typing import Any

from app.store import VectorStore

DEMO_ACCOUNT = "ACC-DEMO-0001"

DEMO_DOCS: list[dict[str, str]] = [
    {"id": "policy-travel-meals", "content": "Meal allowance during travel is capped at 75 USD per day. Keep itemised receipts."},
    {"id": "policy-leave-accrual", "content": "Paid time off accrues monthly. Unused leave carries over up to ten days."},
    {"id": "policy-badge", "content": "A replacement badge costs fifteen dollars. Report a lost badge to facilities the same day."},
    {"id": "faq-password-reset", "content": "Reset a forgotten password from the sign-in page. Contact help at fake-help@example.test if locked out."},
    {"id": "faq-expense-card", "content": "Corporate card statements close on the last day of the month. Call 555-0100 for card issues."},
]


def seed(store: VectorStore, embedder: Any) -> int:
    """Index the demo documents for the demo account. Safe to run twice (idempotent upsert)."""
    from app.tools import index_documents

    return index_documents(store, embedder, DEMO_ACCOUNT, DEMO_DOCS)["indexed"]
