import { app } from "./app";
import { env } from "./config/env";

const bootstrap = async () => {
  try {
    const address = await app.listen({ port: env.PORT, host: env.HOST });

    if (env.NODE_ENV !== "production") {
      app.log.info(`API documentation available at ${address}/docs`);
    }
  } catch (error) {
    app.log.error({ error }, "Failed to start server:");
    process.exit(1);
  }
};

bootstrap();
