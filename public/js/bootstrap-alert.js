/**
 * =================================================================
 * BOOTSTRAP 5 ALERT HELPER
 * =================================================================
 *
 * Description:
 * This script provides a reusable function `showAlert()` to dynamically
 * create and display dismissible Bootstrap 5 alerts. It's designed
 * to be simple and plug-and-play.
 *
 *
 * How to Use:
 *
 * 1. Include this script in your HTML file.
 *
 * 2. Ensure you have a container element in your HTML with the
 * ID `alert-container`. For example:
 * <div id="alert-container"></div>
 *
 * 3. Call the `showAlert()` function from any other script
 * whenever you need to display a message to the user.
 *
 *
 * Function Signature:
 * showAlert(message, type = 'danger', duration = 5000)
 *
 * @param {string} message - The text message you want to display in the alert.
 * @param {string} [type='danger'] - The type of alert. Corresponds to
 * Bootstrap colors. Common types include:
 * 'primary', 'secondary', 'success', 'danger', 'warning', 'info'.
 * @param {number} [duration=5000] - The time in milliseconds before the
 * alert automatically fades out and removes itself.
 *
 *
 * Examples:
 *
 * // To show a red error message:
 * showAlert('Failed to connect to the server.');
 *
 * // To show a green success message:
 * showAlert('Your message was sent successfully!', 'success');
 *
 * // To show a blue info message that lasts for 10 seconds:
 * showAlert('The agent is now using the search tool.', 'info', 10000);
 *
 * =================================================================
 */

/**
 * Creates and displays a Bootstrap 5 alert.
 * @param {string} message The message to display.
 * @param {string} [type='danger'] The Bootstrap alert type ('success', 'danger', etc.).
 * @param {number} [duration=5000] The duration in ms before the alert auto-dismisses.
 */
function showAlert(message, type = 'danger', duration = 5000) {
    // Find the designated container for alerts in the DOM.
    const alertContainer = document.getElementById('alert-container');

    // If the container doesn't exist, log an error and exit.
    if (!alertContainer) {
        console.error("Error: The '#alert-container' element was not found in the DOM.");
        return;
    }

    // Create a new 'div' element to act as a wrapper for our alert.
    const wrapper = document.createElement('div');

    // Populate the wrapper with the Bootstrap alert HTML structure.
    // - `alert-${type}` sets the color.
    // - `alert-dismissible`, `fade`, `show` add the close button and animations.
    // - `data-bs-dismiss="alert"` is the Bootstrap attribute that handles closing.
    wrapper.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;

    // Append the newly created alert to the container.
    alertContainer.append(wrapper);

    // Set a timeout to automatically remove the alert after the specified duration.
    setTimeout(() => {
        // Find the alert element within our wrapper.
        const alertElement = wrapper.querySelector('.alert');
        
        if (alertElement) {
            // Use the Bootstrap Alert instance method to gracefully close and remove the alert.
            // This ensures the fade-out animation completes properly.
            const bsAlert = new bootstrap.Alert(alertElement);
            bsAlert.close();
        }
    }, duration);
}