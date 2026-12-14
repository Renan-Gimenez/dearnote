import { fastify } from "fastify";
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from "fastify-type-provider-zod";

import { fastifySwagger } from "@fastify/swagger";
import fastifyApiReference from "@scalar/fastify-api-reference";

import { appRoutes } from "./modules/app-routes";

import { env } from "./config/env";

const isDevelopment = env.NODE_ENV === "development";

export const app = fastify({
  logger: {
    level: isDevelopment ? "debug" : "info",
    transport: isDevelopment
      ? {
          target: "pino-pretty",
          options: {
            colorize: true,
          },
        }
      : undefined,
  },
  routerOptions: {
    ignoreTrailingSlash: true,
  },
}).withTypeProvider<ZodTypeProvider>();

app.setValidatorCompiler(validatorCompiler);
app.setSerializerCompiler(serializerCompiler);

app.register(fastifySwagger, {
  openapi: {
    info: {
      version: "1.0.0",
      title: "DearNote API",
      description: "API for DearNote",
    },
  },
  transform: jsonSchemaTransform,
});
app.register(fastifyApiReference, {
  routePrefix: "/docs",
});

app.register(appRoutes, { prefix: "/api" });
