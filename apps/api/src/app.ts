import { fastify } from "fastify";
import { fastifyCors } from "@fastify/cors";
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

app.register(fastifyCors, {
  origin: isDevelopment ? true : [env.WEB_BASE_URL],
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  credentials: true,
});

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

if (env.NODE_ENV !== "production") {
  app.register(fastifyApiReference, {
    routePrefix: "/docs",
    configuration: {
      sources: [
        {
          title: "DearNote API",
          url: "/docs/openapi.json",
        },
        {
          title: "Auth",
          url: "/api/auth/open-api/generate-schema",
        },
      ],
    },
  });
}

app.register(appRoutes, { prefix: "/api" });
