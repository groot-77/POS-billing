import asyncio
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent / 'backend'))

from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext
from datetime import datetime, timezone
import os
from dotenv import load_dotenv

ROOT_DIR = Path(__file__).parent.parent / 'backend'
load_dotenv(ROOT_DIR / '.env')

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

async def seed_database():
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    # Check if users already exist
    existing_users = await db.users.count_documents({})
    if existing_users > 0:
        print("Database already seeded. Skipping...")
        return
    
    print("Seeding database...")
    
    # Create demo users
    users = [
        {
            "id": "owner-001",
            "email": "owner@shop.com",
            "password": pwd_context.hash("owner123"),
            "name": "Shop Owner",
            "role": "owner",
            "theme": "light",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "cashier-001",
            "email": "cashier@shop.com",
            "password": pwd_context.hash("cashier123"),
            "name": "Cashier One",
            "role": "cashier",
            "theme": "light",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    await db.users.insert_many(users)
    print(f"Created {len(users)} demo users")
    
    # Create demo products
    products = [
        {
            "id": "prod-001",
            "name": "Rice (1kg)",
            "barcode": "8901234567890",
            "sku": "RICE-1KG",
            "price": 60.0,
            "cost": 50.0,
            "stock": 100,
            "category": "Groceries",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "prod-002",
            "name": "Wheat Flour (1kg)",
            "barcode": "8901234567891",
            "sku": "WHEAT-1KG",
            "price": 45.0,
            "cost": 38.0,
            "stock": 80,
            "category": "Groceries",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "prod-003",
            "name": "Sugar (1kg)",
            "barcode": "8901234567892",
            "sku": "SUGAR-1KG",
            "price": 50.0,
            "cost": 42.0,
            "stock": 60,
            "category": "Groceries",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "prod-004",
            "name": "Cooking Oil (1L)",
            "barcode": "8901234567893",
            "sku": "OIL-1L",
            "price": 150.0,
            "cost": 130.0,
            "stock": 40,
            "category": "Groceries",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "prod-005",
            "name": "Tea Powder (250g)",
            "barcode": "8901234567894",
            "sku": "TEA-250G",
            "price": 120.0,
            "cost": 100.0,
            "stock": 50,
            "category": "Beverages",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "prod-006",
            "name": "Milk (1L)",
            "barcode": "8901234567895",
            "sku": "MILK-1L",
            "price": 60.0,
            "cost": 52.0,
            "stock": 30,
            "category": "Dairy",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "prod-007",
            "name": "Biscuits",
            "barcode": "8901234567896",
            "sku": "BISC-001",
            "price": 20.0,
            "cost": 15.0,
            "stock": 8,
            "category": "Snacks",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "prod-008",
            "name": "Soap",
            "barcode": "8901234567897",
            "sku": "SOAP-001",
            "price": 35.0,
            "cost": 28.0,
            "stock": 70,
            "category": "Personal Care",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "prod-009",
            "name": "Toothpaste",
            "barcode": "8901234567898",
            "sku": "TOOTH-001",
            "price": 50.0,
            "cost": 40.0,
            "stock": 5,
            "category": "Personal Care",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "prod-010",
            "name": "Salt (1kg)",
            "barcode": "8901234567899",
            "sku": "SALT-1KG",
            "price": 20.0,
            "cost": 16.0,
            "stock": 90,
            "category": "Groceries",
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    await db.products.insert_many(products)
    print(f"Created {len(products)} demo products")
    
    # Create demo customers
    customers = [
        {
            "id": "cust-001",
            "name": "Ramesh Kumar",
            "phone": "+91 9876543210",
            "outstanding_balance": 0.0,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "cust-002",
            "name": "Priya Sharma",
            "phone": "+91 9876543211",
            "outstanding_balance": 0.0,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "cust-003",
            "name": "Suresh Patel",
            "phone": "+91 9876543212",
            "outstanding_balance": 0.0,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    await db.customers.insert_many(customers)
    print(f"Created {len(customers)} demo customers")
    
    print("\\n✓ Database seeded successfully!")
    print("\\nDemo Credentials:")
    print("Owner: owner@shop.com / owner123")
    print("Cashier: cashier@shop.com / cashier123")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_database())
