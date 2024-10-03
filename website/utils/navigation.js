/**
 * Extracts the value of a specific query parameter from the window's URL.
 *
 * @param {Window} window - The browser's window object, used to access the current URL.
 * @param {string} target - The name of the query parameter to extract.
 * @returns {string | null} - The value of the specified query parameter, or null if not found or window is undefined.
 */
export const getQueryParam = (window, target) => {
  if (!window || !target) return null; // Check if window and target are provided
  const queryParams = new URLSearchParams(window.location.search); // Parse the query string
  const targetParam = queryParams.get(target); // Get the value of the target query parameter
  return targetParam || null; // Return null if the parameter is not found
};
