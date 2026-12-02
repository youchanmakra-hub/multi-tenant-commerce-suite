"""Smoke and integration tests for public platform & storefront directory endpoints."""
import os
import sys
import tempfile
import unittest

_TMP_DIR = tempfile.mkdtemp(prefix="minishop_test_")
os.environ["DATA_DIR"] = _TMP_DIR
os.environ["UPLOAD_DIR"] = os.path.join(_TMP_DIR, "uploads")
os.environ["BACKUP_DIR"] = os.path.join(_TMP_DIR, "backups")
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(_TMP_DIR, 'test.db')}"
os.environ["ENABLE_DOCS"] = "true"

_BACKEND_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if _BACKEND_ROOT not in sys.path:
    sys.path.insert(0, _BACKEND_ROOT)

from fastapi.testclient import TestClient  # noqa: E402
import main  # noqa: E402
import models  # noqa: E402
from database import SessionLocal  # noqa: E402


class PlatformApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(main.app)

    def test_health_and_docs_enabled(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json(), {"status": "ok"})

        docs = self.client.get("/docs")
        self.assertEqual(docs.status_code, 200)

    def test_platform_stats_returns_live_counts(self):
        res = self.client.get("/api/platform/stats")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertGreaterEqual(body["active_shops"], 1)
        self.assertIn("products", body)
        self.assertIn("categories", body)
        self.assertIn("orders", body)

    def test_shop_directory_search_and_privacy(self):
        res = self.client.get("/api/shops/directory")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertGreaterEqual(body["count"], 1)
        usernames = [s["username"] for s in body["items"]]
        self.assertIn("demo", usernames)

        for shop in body["items"]:
            self.assertNotIn("aba_settings", shop)
            self.assertNotIn("telegram_settings", shop)

        filtered = self.client.get("/api/shops/directory", params={"q": "demo"})
        self.assertEqual(filtered.status_code, 200)
        self.assertTrue(any(s["username"] == "demo" for s in filtered.json()["items"]))

        empty = self.client.get("/api/shops/directory", params={"q": "no_such_shop_xyz"})
        self.assertEqual(empty.status_code, 200)
        self.assertEqual(empty.json()["count"], 0)
        self.assertEqual(empty.json()["items"], [])

    def test_demo_shop_route_still_resolves(self):
        res = self.client.get("/api/shops/demo")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["username"], "demo")

    def test_marketplace_products_search_and_sort(self):
        res = self.client.get("/api/products/marketplace", params={"sort": "price_asc", "limit": 10})
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertGreaterEqual(body["count"], 1)
        items = body["items"]
        self.assertTrue(all("shop_username" in item and "currency" in item for item in items))
        prices = [item["sale_price"] if item["sale_price"] is not None else item["price"] for item in items]
        self.assertEqual(prices, sorted(prices))

        missing = self.client.get("/api/products/marketplace", params={"q": "zzznonexistent999"})
        self.assertEqual(missing.status_code, 200)
        self.assertEqual(missing.json()["count"], 0)

    def test_public_order_status_excludes_pii(self):
        not_found = self.client.get("/api/orders/public/status", params={"order_number": "ORD-MISSING-000"})
        self.assertEqual(not_found.status_code, 404)

        db = SessionLocal()
        try:
            demo = db.query(models.Shop).filter(models.Shop.username == "demo").first()
            order = models.Order(
                shop_id=demo.id,
                order_number="ORD-TEST-STATUS-1",
                customer_name="Private Customer",
                customer_phone="012345678",
                customer_email="private@example.com",
                customer_address="Secret Street 123",
                total=25.50,
                currency="USD",
                payment_status="paid",
                order_status="processing",
            )
            db.add(order)
            db.commit()
        finally:
            db.close()

        res = self.client.get("/api/orders/public/status", params={"order_number": "ORD-TEST-STATUS-1"})
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertEqual(body["order_number"], "ORD-TEST-STATUS-1")
        self.assertEqual(body["order_status"], "processing")
        self.assertEqual(body["payment_status"], "paid")
        self.assertEqual(body["shop_username"], "demo")
        self.assertNotIn("customer_phone", body)
        self.assertNotIn("customer_email", body)
        self.assertNotIn("customer_address", body)


if __name__ == "__main__":
    unittest.main()
