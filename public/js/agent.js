/**
 * =================================================================
 * AGENT.JS - CORE LOGIC
 * =================================================================
 *
 * Description:
 * This is the main JavaScript file for the multi-tool LLM agent.
 * It handles:
 * - User input and form submission.
 * - Maintaining the conversation history.
 * - Defining the tools available to the LLM.
 * - Handling tool calls by executing corresponding functions.
 * - Communicating with the backend server.
 * - Updating the chat UI with messages.
 *
 * =================================================================
 */

// Wait for the DOM to be fully loaded before initializing the agent.
document.addEventListener('DOMContentLoaded', () => {

    // --- 1. INITIALIZATION & DOM REFERENCES ---

    // Initialize the LLM provider utility, which handles the API key and backend communication.
    const llmProvider = new LLMProvider('llm-provider-container');

    // Get references to all the necessary UI elements from the DOM.
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatWindow = document.getElementById('chat-window');
    const sendButton = document.getElementById('send-button');

    // --- 2. GLOBAL STATE ---

    /**
     * @type {Array<object>}
     * The conversation history. This array is sent to the LLM with each request
     * to provide context. It stores messages from the user, the agent, and tool interactions.
     */
    let messages = [];

    // --- 3. TOOL DEFINITIONS ---

    /**
     * @constant {Array<object>} TOOLS
     * An array of tool definitions in the JSON schema format required by the OpenAI API.
     * The LLM uses these definitions to understand what functions it can call,
     * what parameters they take, and when to use them.
     */
    const TOOLS = [{
            type: 'function',
            function: {
                name: 'google_search',
                description: "Searches Google for the given query. Use this for finding real-time information, news, or general knowledge questions.",
                parameters: {
                    type: 'object',
                    properties: {
                        q: {
                            type: 'string',
                            description: 'The search query to send to Google.'
                        },
                    },
                    required: ['q'],
                },
            },
        },
        {
            type: 'function',
            function: {
                name: 'ai_pipe',
                description: "Forwards a prompt to a different, specialized AI model or system. Use this for tasks that are explicitly requested to be handled by another AI, or for complex creative or analytical tasks that might benefit from a different model's expertise.",
                parameters: {
                    type: 'object',
                    properties: {
                        prompt: {
                            type: 'string',
                            description: 'The detailed prompt to forward to the specialized AI pipe.'
                        },
                    },
                    required: ['prompt'],
                },
            },
        },
        {
            type: 'function',
            function: {
                name: 'execute_javascript',
                description: `Executes a string of JavaScript code in a sandboxed environment. Use this for calculations, date/time manipulations, or any logical operation that can be resolved with code. The final expression's result is automatically returned. The environment has access to standard JS libraries like Math and Date. Example: "Calculate 1024 * 768".`,
                parameters: {
                    type: 'object',
                    properties: {
                        code: {
                            type: 'string',
                            description: 'The JavaScript code to execute. Must be a single expression.'
                        },
                    },
                    required: ['code'],
                },
            },
        },
    ];

    // --- 4. TOOL HANDLERS ---

    /**
     * @constant {object} TOOL_HANDLERS
     * A map that associates tool names with their corresponding handler functions.
     * When the LLM decides to call a tool, the agent looks up the tool's name in this
     * object and executes the associated function.
     */
    const TOOL_HANDLERS = {
        /**
         * Calls our backend proxy to perform a Google search.
         * @param {object} args - The arguments for the tool, containing the search query.
         * @param {string} args.q - The search query.
         * @returns {Promise<string>} A JSON string of the search results.
         */
        'google_search': async (args) => {
            console.log(`TOOL: Executing Google Search for query: "${args.q}"`);
            const params = new URLSearchParams({ q: args.q });
            const response = await fetch(`http://localhost:3001/api/search?${params}`);
            const searchResults = await response.json();
            // Return the result as a JSON string for the LLM to process.
            return JSON.stringify(searchResults);
        },

        /**
         * Simulates a call to a proxied AI service.
         * @param {object} args - The arguments for the tool, containing the prompt.
         * @param {string} args.prompt - The prompt to forward.
         * @returns {Promise<string>} A JSON string confirming the operation.
         */
        'ai_pipe': async (args) => {
            console.log(`TOOL: Piping prompt to specialized AI: "${args.prompt}"`);
            // In a real application, this would make a fetch call to another API.
            // For this POC, we'll just simulate a successful response.
            const result = {
                status: 'success',
                message: 'Prompt successfully forwarded to specialized AI.',
                received_prompt: args.prompt
            };
            return JSON.stringify(result);
        },

        /**
         * Executes JavaScript code in a sandboxed environment using the Function constructor.
         * @param {object} args - The arguments for the tool, containing the code.
         * @param {string} args.code - The JavaScript code to execute.
         * @returns {Promise<string>} The result of the executed code or an error message, as a string.
         */
        'execute_javascript': async (args) => {
            console.log(`TOOL: Executing JavaScript code: "${args.code}"`);
            try {
                // The Function constructor creates a new function in the global scope,
                // which provides a basic level of sandboxing.
                const sandboxedFunc = new Function(`return ${args.code}`);
                const result = sandboxedFunc();
                return String(result);
            } catch (error) {
                console.error("JavaScript execution error:", error);
                // Return the error message to the LLM so it can potentially correct the code.
                return `Error: ${error.message}`;
            }
        },
    };

    // --- 5. UI HELPER FUNCTIONS ---

    /**
     * Appends a new message to the chat window and scrolls down.
     * @param {string} role - The role of the message sender ('user', 'agent', 'tool-call', 'tool-result').
     * @param {string} content - The content of the message.
     */
    function updateChatUI(role, content) {
        const messageDiv = document.createElement('div');
        messageDiv.classList.add('chat-message', `${role}-message`);

        // Use <pre> for tool calls and results to preserve formatting.
        if (role === 'tool-call' || role === 'tool-result') {
            const pre = document.createElement('pre');
            pre.textContent = content;
            messageDiv.appendChild(pre);
        } else {
            messageDiv.textContent = content;
        }

        chatWindow.appendChild(messageDiv);
        // Automatically scroll to the bottom of the chat window to show the latest message.
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }


    // --- 6. MAIN AGENT LOGIC ---

    /**
     * The core function that orchestrates the agent's behavior. It follows a loop:
     * 1. Call the LLM with the current conversation history and available tools.
     * 2. If the LLM responds with a text message, display it and end the turn.
     * 3. If the LLM responds with a request to call tools:
     * a. Execute the requested tools in parallel.
     * b. Collect the results.
     * c. Add the results to the conversation history.
     * d. Call itself again to send the results back to the LLM for a final answer.
     */
    async function runAgent() {
        // Disable the form to prevent user input while the agent is processing.
        sendButton.disabled = true;
        userInput.disabled = true;

        try {
            // NOTE: This call sends the entire tool definition with every request.
            // This is how the LLM knows which tools it can call.
            const response = await llmProvider.fetch({
                messages: messages,
                tools: TOOLS,
                tool_choice: 'auto', // The LLM decides when to call tools.
            });

            const assistantMessage = response.message;
            messages.push(assistantMessage);

            // Check if the LLM decided to call tools.
            if (assistantMessage.tool_calls) {
                // Display a message indicating which tools are being used.
                const toolNames = assistantMessage.tool_calls.map(tc => tc.function.name).join(', ');
                updateChatUI('tool-call', `Using tools: ${toolNames}...`);

                // Execute all tool calls concurrently for efficiency.
                const toolPromises = assistantMessage.tool_calls.map(async (toolCall) => {
                    const toolName = toolCall.function.name;
                    const toolArgs = JSON.parse(toolCall.function.arguments);
                    const handler = TOOL_HANDLERS[toolName];

                    if (!handler) {
                        throw new Error(`Unknown tool: ${toolName}`);
                    }

                    // Execute the handler and get the result.
                    const result = await handler(toolArgs);

                    // Return a message object formatted for the API.
                    return {
                        tool_call_id: toolCall.id,
                        role: 'tool',
                        name: toolName,
                        content: result,
                    };
                });

                // Wait for all tool handlers to complete.
                const toolResults = await Promise.all(toolPromises);

                // Add all tool results to the message history and update the UI.
                toolResults.forEach(toolResult => {
                    messages.push(toolResult);
                    updateChatUI('tool-result', `Tool Result [${toolResult.name}]:\n${toolResult.content}`);
                });

                // **Crucially, call the agent again** to process the tool results.
                // This recursive call is the core of the agent's reasoning loop.
                await runAgent();

            } else {
                // If there are no tool calls, the LLM has provided a final answer.
                // Update the UI with the assistant's final text response.
                if (assistantMessage.content) {
                    updateChatUI('agent', assistantMessage.content);
                }
                // Re-enable the form since the turn is complete.
                sendButton.disabled = false;
                userInput.disabled = false;
                userInput.focus();
            }
        } catch (error) {
            console.error('Agent Error:', error);
            showAlert(error.message, 'danger');
            // Re-enable the form in case of an error.
            sendButton.disabled = false;
            userInput.disabled = false;
            userInput.focus();
        }
    }

    // --- 7. EVENT LISTENERS ---

    /**
     * Handles the submission of the user's message.
     */
    chatForm.addEventListener('submit', async (event) => {
        event.preventDefault(); // Prevent the default form submission (page reload).

        const userMessage = userInput.value.trim();
        if (!userMessage) {
            return; // Do nothing if the input is empty.
        }

        // 1. Add the user's message to our global message history.
        messages.push({
            role: 'user',
            content: userMessage
        });

        // 2. Update the chat UI to display the user's message immediately.
        updateChatUI('user', userMessage);

        // 3. Clear the input field and prepare for the next message.
        userInput.value = '';

        // 4. Trigger the main agent loop to process the new message.
        await runAgent();
    });
});