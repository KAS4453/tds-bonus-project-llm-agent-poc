/**
 * =================================================================
 * BOOTSTRAP 5 LLM PROVIDER UTILITY
 * =================================================================
 *
 * Description:
 * This script creates a self-contained class, `LLMProvider`, that
 * renders a simple UI for selecting an LLM and inputting an API key.
 * It securely stores the API key in the browser's localStorage and
 * provides a method to communicate with the backend LLM proxy.
 *
 *
 * How to Use:
 *
 * 1. Include this script in your HTML file.
 *
 * 2. Ensure you have a container element in your HTML where the
 * provider UI should be rendered. For example:
 * <div id="llm-provider-container"></div>
 *
 * 3. In your main agent script (e.g., agent.js), create an
 * instance of the class:
 * const llmProvider = new LLMProvider('llm-provider-container');
 *
 * 4. Use the instance to make API calls:
 * async function runQuery() {
 * try {
 * const messages = [{ role: 'user', content: 'Hello!' }];
 * const response = await llmProvider.fetch(messages);
 * console.log(response);
 * } catch (error) {
 * showAlert(error.message);
 * }
 * }
 *
 * =================================================================
 */

class LLMProvider {
    /**
     * Initializes the LLMProvider, renders its UI, and sets up event listeners.
     * @param {string} containerId The ID of the DOM element where the UI will be rendered.
     */
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        if (!this.container) {
            console.error(`LLMProvider Error: Container with id #${containerId} not found.`);
            return;
        }

        // Key used for storing the API key in the browser's local storage.
        this.storageKey = 'openai_api_key';

        this.render();
        this.addEventListeners();
        this.loadKeyFromStorage();
    }

    /**
     * Renders the HTML for the provider selector and API key input field.
     */
    render() {
        // Uses Bootstrap 5's input-group component for a clean layout.
        this.container.innerHTML = `
            <div class="input-group mb-3">
                <span class="input-group-text">Provider</span>
                <select class="form-select" id="llm-provider-select" style="max-width: 150px;">
                    <option selected>OpenAI</option>
                    </select>
                <span class="input-group-text">API Key</span>
                <input type="password" class="form-control" id="api-key-input" placeholder="Enter your OpenAI API Key...">
            </div>
        `;

        // Store references to the DOM elements for later use.
        this.apiKeyInput = document.getElementById('api-key-input');
    }

    /**
     * Attaches event listeners to the UI elements.
     */
    addEventListeners() {
        // Save the API key to localStorage whenever the user types in the input field.
        this.apiKeyInput.addEventListener('input', () => {
            this.saveKeyToStorage(this.apiKeyInput.value);
        });
    }

    /**
     * Retrieves the API key from localStorage and populates the input field.
     */
    loadKeyFromStorage() {
        const storedKey = localStorage.getItem(this.storageKey);
        if (storedKey) {
            this.apiKeyInput.value = storedKey;
        }
    }

    /**
     * Saves the provided API key to localStorage.
     * @param {string} key The API key to save.
     */
    saveKeyToStorage(key) {
        localStorage.setItem(this.storageKey, key);
    }

    /**
     * Gets the currently stored API key.
     * @returns {string|null} The API key, or null if not set.
     */
    getApiKey() {
        return localStorage.getItem(this.storageKey);
    }

    /**
     * Prepares and sends a request to the backend LLM proxy endpoint.
     * This is the primary method for interacting with the LLM.
     * @param {Array<object>} messages The array of chat messages to send.
     * @returns {Promise<object>} A promise that resolves with the API response.
     * @throws {Error} Throws an error if the API key is missing or if the fetch call fails.
     */
    async fetch(messages) {
        const apiKey = this.getApiKey();

        // Crucial validation: Ensure an API key is set before making a request.
        if (!apiKey) {
            throw new Error('OpenAI API Key is not set. Please enter your key above.');
        }

        // The backend endpoint that proxies requests to the actual OpenAI API.
        const endpoint = 'http://localhost:3001/api/llm';

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ messages }),
            });

            // Check if the server responded with a non-successful status code.
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || `Server responded with status: ${response.status}`);
            }

            // If the request was successful, parse and return the JSON response.
            return await response.json();

        } catch (error) {
            console.error('LLM Fetch Error:', error);
            // Re-throw the error so it can be caught by the calling function.
            throw new Error(`Failed to communicate with the LLM. ${error.message}`);
        }
    }
}