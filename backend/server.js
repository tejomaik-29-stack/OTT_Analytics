
const express = require("express");
const cors = require("cors");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const supabase = require("./supabase");

const app = express();

app.use(cors());
app.use(express.json());

// Project folder
const BASE_DIR = path.resolve(__dirname, "..");

// Serve frontend CSS and other static files
app.use("/static", express.static(path.join(BASE_DIR, "static")));

// Dataset configuration
const DATASETS = {
    "Netflix": {
        file: "data/netflix_titles.db",
        table: "netflix_titles"
    },
    "ZEE5": {
        file: "data/zee5_sample_titles.db",
        table: "zee5_sample_titles"
    },
    "JioHotstar": {
        file: "data/jiohotstar_titles.db",
        table: "jiohotstar_titles"
    }
};

// Store all platform datasets
let platformData = {};
let allData = [];

// ----------------------------------
// LOAD PRIME VIDEO FROM SUPABASE
// ----------------------------------

async function loadPrimeFromSupabase() {

    let allRecords = [];
    let start = 0;
    const batchSize = 1000;

    while (true) {

        const { data, error } = await supabase
            .from("amazon_titles")
            .select("*")
            .range(start, start + batchSize - 1);

        if (error) {
            throw new Error(error.message);
        }

        if (!data || data.length === 0) {
            break;
        }

        allRecords.push(...data);

        if (data.length < batchSize) {
            break;
        }

        start += batchSize;
    }

    if (allRecords.length === 0) {
        throw new Error("No Prime Video records found");
    }

    console.log("Prime Video records:", allRecords.length);

    return allRecords;
}

// ----------------------------------
// LOAD LOCAL SQLITE DATABASES
// ----------------------------------

function loadLocalDataset(filePath, table) {

    return new Promise((resolve, reject) => {

        const fullPath = path.join(BASE_DIR, filePath);

        const db = new sqlite3.Database(
            fullPath,
            sqlite3.OPEN_READONLY,
            (error) => {

                if (error) {
                    return reject(error);
                }

                db.all(
                    `PRAGMA table_info(${table})`,
                    [],
                    (error, columns) => {

                        if (error) {
                            return db.close(() => reject(error));
                        }

                        const hasSourceOrder = columns.some(
                            column => column.name === "source_order"
                        );

                        const query = hasSourceOrder
                            ? `SELECT * FROM ${table} ORDER BY source_order`
                            : `SELECT * FROM ${table}`;

                        db.all(query, [], (error, rows) => {

                            db.close();

                            if (error) {
                                return reject(error);
                            }

                            resolve(rows);
                        });
                    }
                );
            }
        );
    });
}

// ----------------------------------
// STANDARDIZE DATASETS
// ----------------------------------

function prepareDataset(records, platform) {

    if (!records || records.length === 0) {
        throw new Error(platform + " dataset is empty");
    }

    let data = records.map(record => {

        const row = {};

        // Convert column names to lowercase
        for (const key of Object.keys(record)) {
            row[key.trim().toLowerCase()] = record[key];
        }

        return row;
    });

    // Rename JioHotstar columns
    if (platform === "JioHotstar") {

        data = data.map(row => ({
            ...row,

            release_year: row.year,
            rating: row.age_rating,
            listed_in: row.genre,
            duration: row.running_time,
            country: "Not Available"
        }));
    }

    // Required columns
    const required = [
        "title",
        "type",
        "release_year"
    ];

    for (const column of required) {

        if (!data[0] ||
            !Object.prototype.hasOwnProperty.call(data[0], column)) {

            throw new Error(
                platform + " is missing column: " + column
            );
        }
    }

    // Optional columns
    const optional = [
        "rating",
        "duration",
        "listed_in",
        "description",
        "country"
    ];

    // Fill missing values
    data = data.map(row => {

        optional.forEach(column => {

            if (
                row[column] === null ||
                row[column] === undefined ||
                row[column] === ""
            ) {
                row[column] = "Not Available";
            }
        });

        row.platform = platform;

        return row;
    });

    return data;
}

// ----------------------------------
// LOAD ALL FOUR PLATFORMS
// ----------------------------------

async function loadAllDatasets() {

    console.log("Loading OTT datasets...");

    // Prime Video from Supabase
    const primeRecords = await loadPrimeFromSupabase();

    platformData["Prime Video"] = prepareDataset(
        primeRecords,
        "Prime Video"
    );

    // Netflix, ZEE5 and JioHotstar from SQLite
    for (const [platform, config] of Object.entries(DATASETS)) {

        const records = await loadLocalDataset(
            config.file,
            config.table
        );

        platformData[platform] = prepareDataset(
            records,
            platform
        );

        console.log(
            platform + " records:",
            platformData[platform].length
        );
    }

    // Combine all datasets
    allData = Object.values(platformData).flat();

    console.log("\nAll datasets loaded successfully!");
    console.log("Total combined records:", allData.length);
}

// ----------------------------------
// NORMALIZE SEARCH TEXT
// ----------------------------------

function normalize(text) {

    return String(text)
        .toLowerCase()
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .replace(/\s+/g, " ");
}

// ----------------------------------
// HOME PAGE
// ----------------------------------

app.get("/", (req, res) => {

    res.sendFile(
        path.join(BASE_DIR, "templates", "index.html")
    );
});

// ----------------------------------
// DASHBOARD STATISTICS API
// ----------------------------------

app.get("/api/stats", (req, res) => {

    try {

        const netflix = platformData["Netflix"];

        if (!netflix) {
            throw new Error("Netflix data is not loaded");
        }

        const totalMovies = netflix.filter(
            item => String(item.type).toLowerCase() === "movie"
        ).length;

        const totalShows = netflix.filter(
            item => String(item.type).toLowerCase() === "tv show"
        ).length;

        const years = netflix
            .map(item => Number(item.release_year))
            .filter(year => Number.isFinite(year));

        const platformStats = {};

        for (const [platform, data] of Object.entries(platformData)) {

            platformStats[platform] = {

                total_titles: data.length,

                total_movies: data.filter(
                    item => String(item.type).toLowerCase() === "movie"
                ).length,

                total_shows: data.filter(
                    item => String(item.type).toLowerCase() === "tv show"
                ).length
            };
        }

        res.json({

            total_titles: netflix.length,

            total_movies: totalMovies,

            total_shows: totalShows,

            earliest_year: years.length
                ? Math.min(...years)
                : 0,

            latest_year: years.length
                ? Math.max(...years)
                : 0,

            all_total_titles: allData.length,

            platform_stats: platformStats

        });

    } catch (error) {

        res.status(500).json({
            error: error.message
        });
    }
});

// ----------------------------------
// MOVIE SEARCH API
// ----------------------------------

app.get("/api/movies", (req, res) => {

    try {

        const search = String(req.query.q || "").trim();

        const selectedPlatform = String(
            req.query.platform || "Netflix"
        ).trim();

        let movies;

        // All platforms
        if (selectedPlatform.toLowerCase() === "all") {

            movies = allData;

        } else {

            const matchingPlatform = Object.keys(platformData).find(
                name =>
                    name.toLowerCase() === selectedPlatform.toLowerCase()
            );

            if (!matchingPlatform) {

                return res.status(400).json({
                    error: "Unknown platform"
                });
            }

            movies = platformData[matchingPlatform];
        }

        // Search by title
        if (search) {

            const searchText = normalize(search);

            movies = movies.filter(movie =>
                normalize(movie.title).includes(searchText)
            );
        }

        // Return required columns only
        const result = movies.slice(0, 100).map(movie => ({

            title: movie.title,
            type: movie.type,
            release_year: movie.release_year,
            rating: movie.rating,
            duration: movie.duration,
            listed_in: movie.listed_in,
            description: movie.description,
            platform: movie.platform

        }));

        res.json(result);

    } catch (error) {

        res.status(500).json({
            error: error.message
        });
    }
});

// ----------------------------------
// START SERVER
// ----------------------------------

async function startServer() {

    try {

        await loadAllDatasets();

        const PORT = 5001;

        app.listen(PORT, () => {

            console.log("\n--------------------------------");
            console.log("OTT ANALYTICS BACKEND STARTED");
            console.log("--------------------------------");

            console.log(
                `Server running at http://localhost:${PORT}`
            );

            console.log("Supabase connected");
            console.log("All four OTT datasets loaded");
        });

    } catch (error) {

        console.error("Backend startup failed:", error.message);

        process.exit(1);
    }
}

startServer();
