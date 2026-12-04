
from flask import Flask, render_template, request, jsonify
import pandas as pd
import re
import os
import sqlite3
from contextlib import closing
from pathlib import Path
from dotenv import load_dotenv
from supabase import create_client

app = Flask(__name__)

# Load environment variables
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

# Supabase connection
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("Supabase URL or key is missing in .env")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

print("Supabase connected successfully!")


# Local dataset locations
DATASETS = {
    "Netflix": "data/netflix_titles.db",
    "ZEE5": "data/zee5_sample_titles.db",
    "JioHotstar": "data/jiohotstar_titles.db"
}


# Load Prime Video from Supabase
def load_prime_from_supabase():

    all_records = []
    start = 0
    batch_size = 1000

    while True:

        response = (
            supabase
            .table("amazon_titles")
            .select("*")
            .range(start, start + batch_size - 1)
            .execute()
        )

        records = response.data

        if not records:
            break

        all_records.extend(records)

        if len(records) < batch_size:
            break

        start += batch_size

    data = pd.DataFrame(all_records)

    if data.empty:
        raise ValueError("No records found in Supabase amazon_titles table")

    print("Prime Video records loaded:", len(data))

    return data


# Load local SQLite datasets
def load_local_dataset(file_path, platform):

    full_path = BASE_DIR / file_path

    if not full_path.exists():
        raise FileNotFoundError(
            f"{platform} database not found: {full_path}"
        )

    table_names = {
        "Netflix": "netflix_titles",
        "ZEE5": "zee5_sample_titles",
        "JioHotstar": "jiohotstar_titles"
    }

    table = table_names[platform]

    with closing(sqlite3.connect(full_path)) as connection:

        # Check whether source_order exists
        columns = pd.read_sql_query(
            f"PRAGMA table_info({table})",
            connection
        )["name"].tolist()

        if "source_order" in columns:
            query = f"SELECT * FROM {table} ORDER BY source_order"
        else:
            query = f"SELECT * FROM {table}"

        data = pd.read_sql_query(query, connection)

    return data


# Standardize every dataset
def prepare_dataset(data, platform):

    data.columns = data.columns.str.strip().str.lower()

    # Rename JioHotstar columns
    if platform == "JioHotstar":

        data = data.rename(columns={
            "year": "release_year",
            "age_rating": "rating",
            "genre": "listed_in",
            "running_time": "duration"
        })

        data["country"] = "Not Available"

    # Check required columns
    required = ["title", "type", "release_year"]

    for column in required:

        if column not in data.columns:
            raise ValueError(
                f"{platform} dataset is missing column: {column}"
            )

    # Add optional columns if missing
    optional = [
        "rating",
        "duration",
        "listed_in",
        "description",
        "country"
    ]

    for column in optional:

        if column not in data.columns:
            data[column] = "Not Available"

    # Clean missing values
    data = data.fillna("Not Available")

    # Add platform
    data["platform"] = platform

    return data


# Load all platforms
platform_data = {}

# Prime Video from Supabase
prime_data = load_prime_from_supabase()

platform_data["Prime Video"] = prepare_dataset(
    prime_data,
    "Prime Video"
)

# Other platforms from SQLite
for platform, path in DATASETS.items():

    local_data = load_local_dataset(path, platform)

    platform_data[platform] = prepare_dataset(
        local_data,
        platform
    )

# Combine all platforms
all_data = pd.concat(
    platform_data.values(),
    ignore_index=True
)

print("\nAll datasets loaded successfully!")

for platform, data in platform_data.items():
    print(platform, ":", len(data), "records")


# Normalize search text
def normalize(text):

    text = str(text).lower()
    text = text.replace("&", " and ")
    text = re.sub(r"[^a-z0-9]+", " ", text)

    return " ".join(text.split())


# Main dashboard
@app.route("/")
def home():

    return render_template("index.html")


# Dashboard statistics
@app.route("/api/stats")
def get_stats():

    netflix = platform_data["Netflix"]

    total_movies = int(
        (netflix["type"].str.lower() == "movie").sum()
    )

    total_shows = int(
        (netflix["type"].str.lower() == "tv show").sum()
    )

    years = pd.to_numeric(
        netflix["release_year"],
        errors="coerce"
    ).dropna()

    platform_stats = {}

    for platform, data in platform_data.items():

        platform_stats[platform] = {
            "total_titles": len(data),

            "total_movies": int(
                (data["type"].str.lower() == "movie").sum()
            ),

            "total_shows": int(
                (data["type"].str.lower() == "tv show").sum()
            )
        }

    return jsonify({

        "total_titles": len(netflix),

        "total_movies": total_movies,

        "total_shows": total_shows,

        "earliest_year": (
            int(years.min()) if not years.empty else 0
        ),

        "latest_year": (
            int(years.max()) if not years.empty else 0
        ),

        "all_total_titles": len(all_data),

        "platform_stats": platform_stats

    })


# Movie search API
@app.route("/api/movies")
def get_movies():

    search = request.args.get("q", "").strip()

    selected_platform = request.args.get(
        "platform", "Netflix"
    ).strip()

    if selected_platform.lower() == "all":

        movies = all_data.copy()

    else:

        matching_platform = next(
            (
                name for name in platform_data
                if name.lower() == selected_platform.lower()
            ),
            None
        )

        if matching_platform is None:

            return jsonify({
                "error": "Unknown platform"
            }), 400

        movies = platform_data[matching_platform].copy()

    # Search by title
    if search:

        search_text = normalize(search)

        movies = movies[
            movies["title"].apply(
                lambda title: search_text in normalize(title)
            )
        ]

    columns = [
        "title",
        "type",
        "release_year",
        "rating",
        "duration",
        "listed_in",
        "description",
        "platform"
    ]

    return jsonify(
        movies[columns].head(100).to_dict(orient="records")
    )


# Run Flask
if __name__ == "__main__":

    app.run(
        debug=True,
        port=5000
    )
