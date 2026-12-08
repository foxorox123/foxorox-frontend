const configuredUrl = process.env.REACT_APP_SANDBOX_BACKEND_URL;
const backendUrl = new URL(configuredUrl);
if (
  backendUrl.protocol !== "https:" ||
  backendUrl.hostname === "foxorox-backend.onrender.com" ||
  /(^|\.)foxorox\.com$/i.test(backendUrl.hostname)
) throw new Error("A separate HTTPS sandbox backend is required");

export default backendUrl.origin;
