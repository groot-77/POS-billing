from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Literal
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import jwt, JWTError

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: EmailStr
    name: str
    role: Literal["owner", "cashier"]
    theme: Literal["light", "dark"] = "light"
    created_at: datetime

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: Literal["owner", "cashier"]

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class LoginResponse(BaseModel):
    token: str
    user: User

class ThemeUpdate(BaseModel):
    theme: Literal["light", "dark"]

class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    barcode: Optional[str] = None
    sku: Optional[str] = None
    price: float
    cost: float = 0.0
    stock: int = 0
    category: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class ProductCreate(BaseModel):
    name: str
    barcode: Optional[str] = None
    sku: Optional[str] = None
    price: float
    cost: float = 0.0
    stock: int = 0
    category: Optional[str] = None

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    barcode: Optional[str] = None
    sku: Optional[str] = None
    price: Optional[float] = None
    cost: Optional[float] = None
    stock: Optional[int] = None
    category: Optional[str] = None

class Customer(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    phone: str
    outstanding_balance: float = 0.0
    created_at: datetime

class CustomerCreate(BaseModel):
    name: str
    phone: str

class BillItem(BaseModel):
    product_id: str
    product_name: str
    quantity: int
    price: float
    total: float

class Bill(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    bill_number: str
    items: List[BillItem]
    subtotal: float
    tax: float
    discount: float
    grand_total: float
    payment_mode: Literal["cash", "upi", "card", "khata"]
    customer_id: Optional[str] = None
    customer_name: Optional[str] = None
    cashier_id: str
    cashier_name: str
    created_at: datetime

class BillCreate(BaseModel):
    items: List[BillItem]
    subtotal: float
    tax: float
    discount: float
    grand_total: float
    payment_mode: Literal["cash", "upi", "card", "khata"]
    customer_id: Optional[str] = None

class KhataTransaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    customer_id: str
    customer_name: str
    amount: float
    type: Literal["credit", "payment"]
    bill_id: Optional[str] = None
    created_at: datetime

class KhataPayment(BaseModel):
    customer_id: str
    amount: float

class ShopSettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    shop_name: str
    address: str
    phone: str
    footer_message: str
    gst_number: Optional[str] = None

class ShopSettingsUpdate(BaseModel):
    shop_name: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    footer_message: Optional[str] = None
    gst_number: Optional[str] = None

class DashboardStats(BaseModel):
    today_sales: float
    today_bills: int
    total_customers: int
    low_stock_items: int
    outstanding_khata: float

@api_router.post("/auth/register", response_model=User)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    from uuid import uuid4
    user_id = str(uuid4())
    hashed_pwd = hash_password(user_data.password)
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password": hashed_pwd,
        "name": user_data.name,
        "role": user_data.role,
        "theme": "light",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    user_doc.pop("password")
    user_doc["created_at"] = datetime.fromisoformat(user_doc["created_at"])
    return User(**user_doc)

@api_router.post("/auth/login", response_model=LoginResponse)
async def login(credentials: LoginRequest):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": user["id"], "role": user["role"]})
    user.pop("password")
    user["created_at"] = datetime.fromisoformat(user["created_at"])
    return LoginResponse(token=token, user=User(**user))

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    current_user["created_at"] = datetime.fromisoformat(current_user["created_at"]) if isinstance(current_user["created_at"], str) else current_user["created_at"]
    return User(**current_user)

@api_router.put("/auth/theme", response_model=User)
async def update_theme(theme_data: ThemeUpdate, current_user: dict = Depends(get_current_user)):
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"theme": theme_data.theme}})
    current_user["theme"] = theme_data.theme
    current_user["created_at"] = datetime.fromisoformat(current_user["created_at"]) if isinstance(current_user["created_at"], str) else current_user["created_at"]
    return User(**current_user)

@api_router.post("/products", response_model=Product)
async def create_product(product_data: ProductCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "owner":
        raise HTTPException(status_code=403, detail="Only owners can create products")
    
    from uuid import uuid4
    product_id = str(uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    product_doc = {
        "id": product_id,
        **product_data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    await db.products.insert_one(product_doc)
    product_doc["created_at"] = datetime.fromisoformat(product_doc["created_at"])
    product_doc["updated_at"] = datetime.fromisoformat(product_doc["updated_at"])
    return Product(**product_doc)

@api_router.get("/products", response_model=List[Product])
async def get_products(current_user: dict = Depends(get_current_user)):
    products = await db.products.find({}, {"_id": 0}).to_list(1000)
    for p in products:
        p["created_at"] = datetime.fromisoformat(p["created_at"]) if isinstance(p["created_at"], str) else p["created_at"]
        p["updated_at"] = datetime.fromisoformat(p["updated_at"]) if isinstance(p["updated_at"], str) else p["updated_at"]
    return [Product(**p) for p in products]

@api_router.get("/products/search")
async def search_products(q: str, current_user: dict = Depends(get_current_user)):
    products = await db.products.find({
        "$or": [
            {"name": {"$regex": q, "$options": "i"}},
            {"barcode": q},
            {"sku": q}
        ]
    }, {"_id": 0}).to_list(100)
    for p in products:
        p["created_at"] = datetime.fromisoformat(p["created_at"]) if isinstance(p["created_at"], str) else p["created_at"]
        p["updated_at"] = datetime.fromisoformat(p["updated_at"]) if isinstance(p["updated_at"], str) else p["updated_at"]
    return [Product(**p) for p in products]

@api_router.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: str, current_user: dict = Depends(get_current_user)):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    product["created_at"] = datetime.fromisoformat(product["created_at"]) if isinstance(product["created_at"], str) else product["created_at"]
    product["updated_at"] = datetime.fromisoformat(product["updated_at"]) if isinstance(product["updated_at"], str) else product["updated_at"]
    return Product(**product)

@api_router.put("/products/{product_id}", response_model=Product)
async def update_product(product_id: str, product_data: ProductUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "owner":
        raise HTTPException(status_code=403, detail="Only owners can update products")
    
    update_data = {k: v for k, v in product_data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.products.update_one({"id": product_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    product["created_at"] = datetime.fromisoformat(product["created_at"]) if isinstance(product["created_at"], str) else product["created_at"]
    product["updated_at"] = datetime.fromisoformat(product["updated_at"]) if isinstance(product["updated_at"], str) else product["updated_at"]
    return Product(**product)

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "owner":
        raise HTTPException(status_code=403, detail="Only owners can delete products")
    
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted"}

@api_router.post("/customers", response_model=Customer)
async def create_customer(customer_data: CustomerCreate, current_user: dict = Depends(get_current_user)):
    from uuid import uuid4
    customer_id = str(uuid4())
    
    customer_doc = {
        "id": customer_id,
        **customer_data.model_dump(),
        "outstanding_balance": 0.0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.customers.insert_one(customer_doc)
    customer_doc["created_at"] = datetime.fromisoformat(customer_doc["created_at"])
    return Customer(**customer_doc)

@api_router.get("/customers", response_model=List[Customer])
async def get_customers(current_user: dict = Depends(get_current_user)):
    customers = await db.customers.find({}, {"_id": 0}).to_list(1000)
    for c in customers:
        c["created_at"] = datetime.fromisoformat(c["created_at"]) if isinstance(c["created_at"], str) else c["created_at"]
    return [Customer(**c) for c in customers]

@api_router.get("/customers/{customer_id}", response_model=Customer)
async def get_customer(customer_id: str, current_user: dict = Depends(get_current_user)):
    customer = await db.customers.find_one({"id": customer_id}, {"_id": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    customer["created_at"] = datetime.fromisoformat(customer["created_at"]) if isinstance(customer["created_at"], str) else customer["created_at"]
    return Customer(**customer)

@api_router.post("/bills", response_model=Bill)
async def create_bill(bill_data: BillCreate, current_user: dict = Depends(get_current_user)):
    from uuid import uuid4
    
    last_bill = await db.bills.find_one({}, {"_id": 0, "bill_number": 1}, sort=[("created_at", -1)])
    if last_bill and last_bill.get("bill_number"):
        last_num = int(last_bill["bill_number"].split("-")[1])
        bill_number = f"BILL-{last_num + 1:06d}"
    else:
        bill_number = "BILL-000001"
    
    bill_id = str(uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    customer_name = None
    if bill_data.customer_id:
        customer = await db.customers.find_one({"id": bill_data.customer_id}, {"_id": 0})
        if customer:
            customer_name = customer["name"]
            if bill_data.payment_mode == "khata":
                await db.customers.update_one(
                    {"id": bill_data.customer_id},
                    {"$inc": {"outstanding_balance": bill_data.grand_total}}
                )
                
                txn_doc = {
                    "id": str(uuid4()),
                    "customer_id": bill_data.customer_id,
                    "customer_name": customer_name,
                    "amount": bill_data.grand_total,
                    "type": "credit",
                    "bill_id": bill_id,
                    "created_at": now
                }
                await db.khata_transactions.insert_one(txn_doc)
    
    for item in bill_data.items:
        await db.products.update_one(
            {"id": item.product_id},
            {"$inc": {"stock": -item.quantity}}
        )
    
    bill_doc = {
        "id": bill_id,
        "bill_number": bill_number,
        "items": [item.model_dump() for item in bill_data.items],
        "subtotal": bill_data.subtotal,
        "tax": bill_data.tax,
        "discount": bill_data.discount,
        "grand_total": bill_data.grand_total,
        "payment_mode": bill_data.payment_mode,
        "customer_id": bill_data.customer_id,
        "customer_name": customer_name,
        "cashier_id": current_user["id"],
        "cashier_name": current_user["name"],
        "created_at": now
    }
    
    await db.bills.insert_one(bill_doc)
    bill_doc["created_at"] = datetime.fromisoformat(bill_doc["created_at"])
    return Bill(**bill_doc)

@api_router.get("/bills", response_model=List[Bill])
async def get_bills(current_user: dict = Depends(get_current_user)):
    bills = await db.bills.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for b in bills:
        b["created_at"] = datetime.fromisoformat(b["created_at"]) if isinstance(b["created_at"], str) else b["created_at"]
    return [Bill(**b) for b in bills]

@api_router.get("/bills/{bill_id}", response_model=Bill)
async def get_bill(bill_id: str, current_user: dict = Depends(get_current_user)):
    bill = await db.bills.find_one({"id": bill_id}, {"_id": 0})
    if not bill:
        raise HTTPException(status_code=404, detail="Bill not found")
    bill["created_at"] = datetime.fromisoformat(bill["created_at"]) if isinstance(bill["created_at"], str) else bill["created_at"]
    return Bill(**bill)

@api_router.post("/khata/payment")
async def record_khata_payment(payment: KhataPayment, current_user: dict = Depends(get_current_user)):
    from uuid import uuid4
    
    customer = await db.customers.find_one({"id": payment.customer_id}, {"_id": 0})
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    if customer["outstanding_balance"] < payment.amount:
        raise HTTPException(status_code=400, detail="Payment amount exceeds outstanding balance")
    
    await db.customers.update_one(
        {"id": payment.customer_id},
        {"$inc": {"outstanding_balance": -payment.amount}}
    )
    
    txn_doc = {
        "id": str(uuid4()),
        "customer_id": payment.customer_id,
        "customer_name": customer["name"],
        "amount": payment.amount,
        "type": "payment",
        "bill_id": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.khata_transactions.insert_one(txn_doc)
    
    return {"message": "Payment recorded successfully"}

@api_router.get("/khata/transactions/{customer_id}", response_model=List[KhataTransaction])
async def get_customer_transactions(customer_id: str, current_user: dict = Depends(get_current_user)):
    transactions = await db.khata_transactions.find({"customer_id": customer_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for t in transactions:
        t["created_at"] = datetime.fromisoformat(t["created_at"]) if isinstance(t["created_at"], str) else t["created_at"]
    return [KhataTransaction(**t) for t in transactions]

@api_router.get("/settings/shop", response_model=ShopSettings)
async def get_shop_settings(current_user: dict = Depends(get_current_user)):
    settings = await db.shop_settings.find_one({}, {"_id": 0})
    if not settings:
        default_settings = {
            "shop_name": "My Retail Shop",
            "address": "123 Main Street",
            "phone": "+91 1234567890",
            "footer_message": "Thank you for shopping with us!",
            "gst_number": None
        }
        await db.shop_settings.insert_one(default_settings)
        return ShopSettings(**default_settings)
    return ShopSettings(**settings)

@api_router.put("/settings/shop", response_model=ShopSettings)
async def update_shop_settings(settings_data: ShopSettingsUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "owner":
        raise HTTPException(status_code=403, detail="Only owners can update shop settings")
    
    update_data = {k: v for k, v in settings_data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    await db.shop_settings.update_one({}, {"$set": update_data}, upsert=True)
    settings = await db.shop_settings.find_one({}, {"_id": 0})
    return ShopSettings(**settings)

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "owner":
        raise HTTPException(status_code=403, detail="Only owners can view dashboard stats")
    
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    
    today_bills = await db.bills.find({"created_at": {"$gte": today_start}}, {"_id": 0}).to_list(1000)
    today_sales = sum(bill["grand_total"] for bill in today_bills)
    
    total_customers = await db.customers.count_documents({})
    
    low_stock_items = await db.products.count_documents({"stock": {"$lte": 10}})
    
    customers = await db.customers.find({}, {"_id": 0, "outstanding_balance": 1}).to_list(1000)
    outstanding_khata = sum(c["outstanding_balance"] for c in customers)
    
    return DashboardStats(
        today_sales=today_sales,
        today_bills=len(today_bills),
        total_customers=total_customers,
        low_stock_items=low_stock_items,
        outstanding_khata=outstanding_khata
    )

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()