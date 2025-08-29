/*
 * =================================================================
 * SETUP INSTRUCTIONS
 * =================================================================
 *
 * 1. INSTALL DEPENDENCIES:
 * Open your terminal in the 'backend' directory and run:
 * npm install
 *
 * 2. CREATE AND CONFIGURE THE .env FILE:
 * Make sure you have a .env file in this directory with your
 * API keys defined, like this:
 * OPENAI_API_KEY="your_openai_key_here"
 * GOOGLE_API_KEY="your_google_api_key_here"
 * GOOGLE_CX_ID="your_google_cx_id_here"
 *
 * 3. RUN THE SERVER:
 * From the 'backend' directory, run:
 * npm start
 *
 * The server will start, typically on port 3001.
 * You'll see a message "Server running on port 3001" in the console.
 */

// Import necessary packages
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const OpenAI = require('openai');
require('dotenv').config(); // Load environment variables from .env file

// --- Initialize Express App and Middleware ---
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors()); // Enable Cross-Origin Resource Sharing for your frontend
app.use(express.json()); // Enable the server to parse JSON in request bodies

// --- Initialize API Clients ---
// Securely initialize the OpenAI client with the API key from the .env file
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

// =================================================================
// API ENDPOINTS
// =================================================================

/**
 * @route   POST /api/llm
 * @desc    Forwards a chat conversation to the OpenAI API.
 * @access  Public
 * @body    { messages: [{ role: 'user', content: 'Hello!' }] }
 */
// CORRECT - Handles messages, tools, and tool_choice
// Double-check your server.js has this exact code
app.post('/api/llm', async (req, res) => {
    try {
        const { messages, tools, tool_choice } = req.body;

        if (!messages) {
            return res.status(400).json({ error: 'Messages array is required.' });
        }

        const completion = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: messages,
            tools: tools,
            tool_choice: tool_choice,
        });

        res.json(completion.choices[0]);

    } catch (error) {
        // This is the line that prints the detailed error to your terminal
        console.error('Error calling OpenAI API:', error);
        res.status(500).json({ error: 'Failed to fetch response from OpenAI.' });
    }
});


/**
 * @route   GET /api/search
 * @desc    Performs a Google search and returns the results.
 * @access  Public
 * @query   ?q=<your_search_query>
 */
app.get('/api/search', async (req, res) => {
    try {
        // Get the search query 'q' from the URL query parameters
        const searchQuery = req.query.q;

        if (!searchQuery) {
            return res.status(400).json({ error: 'Search query "q" is required.' });
        }

        const API_KEY = process.env.GOOGLE_API_KEY;
        const CX_ID = process.env.GOOGLE_CX_ID;
        const url = `https://www.googleapis.com/customsearch/v1?key=${API_KEY}&cx=${CX_ID}&q=${searchQuery}`;

        // Make the GET request to the Google Custom Search API
        const response = await axios.get(url);

        // Return only the 'items' array from the Google API response
        res.json(response.data.items || []);

    } catch (error) {
        console.error('Error calling Google Search API:', error.message);
        res.status(500).json({ error: 'Failed to fetch search results.' });
    }
});


// --- Start the Server ---
app.listen(PORT, () => {
    console.log(`✅ Server running on port ${PORT}`);
});