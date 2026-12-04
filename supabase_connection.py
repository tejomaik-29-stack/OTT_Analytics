
import os
from pathlib import Path
from dotenv import load_dotenv
from supabase import create_client

# Find project folder
BASE_DIR = Path(__file__).resolve().parent

# Find .env file
env_path = BASE_DIR / ".env"

print("ENV file exists:", env_path.exists())

# Load credentials
load_dotenv(env_path, override=True)

url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")

# Check credentials safely
print("URL found:", bool(url))
print("KEY found:", bool(key))

if not url or not key:
    print("Please check your .env file!")
    raise SystemExit

# Connect to Supabase
supabase = create_client(url, key)

print("Supabase connection initialized!")

# Test database
response = supabase.table(
    "amazon_titles"
).select("*").limit(5).execute()

print("Database records:")
print(response.data)
