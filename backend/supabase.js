
const { createClient } = require("@supabase/supabase-js");
const path = require("path");
require("dotenv").config({
    path: path.resolve(__dirname, "../.env")
});

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    throw new Error(
        "Supabase URL or key is missing. Check your .env file."
    );
}

const supabase = createClient(
    supabaseUrl,
    supabaseKey,
    {
        auth: {
            persistSession: false,
            autoRefreshToken: false
        }
    }
);

console.log("Supabase client initialized successfully!");

module.exports = supabase;
