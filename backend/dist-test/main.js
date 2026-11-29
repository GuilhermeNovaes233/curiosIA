"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule, { logger: ['log', 'warn', 'error'] });
    app.setGlobalPrefix('api');
    app.enableShutdownHooks();
    // The ALB sits in front of the app: trust X-Forwarded-For to get the real client IP
    app.getHttpAdapter().getInstance().set('trust proxy', 1);
    const port = Number(process.env.PORT ?? 3001);
    await app.listen(port, '0.0.0.0');
}
void bootstrap();
//# sourceMappingURL=main.js.map