import { app } from "./app";
import { env } from "./config/env";

const bootstrap = async () => {
  await app.listen({ port: env.PORT, host: env.HOST });
  console.log(`Server running on port ${env.PORT}`);
};

bootstrap().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
