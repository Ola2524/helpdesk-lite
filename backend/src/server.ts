import "dotenv/config";
import { createApp } from "./app.js";

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is not set. Add it to backend/.env");
  process.exit(1);
}

const port = Number(process.env.PORT || 4000);

createApp().listen(port, "0.0.0.0", () => {
  console.log(`helpdesk-backend listening on :${port}`);
});
