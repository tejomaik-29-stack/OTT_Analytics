# 🎬 OTT Analytics Dashboard

## 📌 Project Overview

The **OTT Analytics Dashboard** is a web-based data analytics platform designed to explore, analyse, and compare content across popular OTT streaming platforms such as Netflix, Amazon Prime Video, JioHotstar, and ZEE5.

The dashboard transforms streaming platform datasets into meaningful insights through interactive visualisations, platform comparisons, content analysis, and movie exploration.

## 🎯 Objectives

- Analyse movies and TV shows across OTT platforms.
- Compare content availability across streaming services.
- Visualise movie and TV show distributions.
- Explore popular genres and content categories.
- Search and filter movies and TV shows.
- Understand streaming content trends using data analytics.

## ✨ Features

### 1. Dashboard
- Total number of titles.
- Total movies and TV shows.
- Dataset release-year range.
- Interactive content distribution chart.

### 2. Platform Comparison
Compare content datasets from:
- Netflix
- Amazon Prime Video
- JioHotstar
- ZEE5

### 3. Content Analysis
Explore the distribution of movies, TV shows, release years, and content ratings.

### 4. Genre Analysis
Discover different content categories, including drama, comedy, documentaries, and action.

### 5. Country Analysis
Explore content production and geographical distribution.

### 6. Movie Explorer
- Search movies and TV shows.
- Filter content by OTT platform.
- View release year and content rating.
- Explore duration, genre, and descriptions.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | User interface and styling |
| JavaScript | Frontend functionality |
| Python | Backend development and data processing |
| Flask | Backend API |
| SQLite | Dataset storage |
| Supabase PostgreSQL | Cloud database integration |
| Chart.js | Interactive data visualisation |
| Pandas | Data analysis and processing |

## 📂 Project Structure

```text
OTT_Analytics/
│
├── app.py
├── backend/
│
├── static/
│   ├── style.css
│   └── script.js
│
├── templates/
│   └── index.html
│
├── data/
│   ├── netflix_titles.db
│   ├── prime_titles.db
│   ├── zee5_sample_titles.db
│   └── jiohotstar_titles.db
│
├── README.md
└── requirements.txt
```

*The structure above represents the main project components; adjust filenames to match your actual repository.*

## 📊 Datasets

The project uses OTT datasets containing information about:
- Movie and TV show titles
- Content type
- Release year
- Genre
- Age rating
- Duration
- Country
- Description

## ⚙️ Installation and Setup

### Step 1: Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Navigate to the project folder

```bash
cd OTT_Analytics
```

### Step 3: Create a virtual environment

```bash
python -m venv venv
```

### Step 4: Activate the environment

Windows:

```bash
venv\Scripts\activate
```

### Step 5: Install dependencies

```bash
pip install -r requirements.txt
```

### Step 6: Run the application

```bash
python app.py
```

### Step 7: Open in browser

```text
http://127.0.0.1:5000
```

## 🚀 Future Enhancements

- AI-powered movie recommendations.
- Advanced OTT platform comparisons.
- More interactive analytics and visualisations.
- Real-time streaming trend analysis.
- Improved filtering and search functionality.
- Advanced insights using machine learning.

## 🎓 Project Purpose

This project demonstrates the practical application of web development, database management, Python programming, and data analytics to understand and visualise OTT streaming trends.

## 👩‍💻 Author

**Tejomai Kandrati**

GitHub: [tejomaik-29-stack](https://github.com/tejomaik-29-stack)

---

⭐ If you find this project interesting, consider giving the repository a star!
