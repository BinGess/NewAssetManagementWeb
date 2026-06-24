import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AssetsModule } from "./assets/assets.module";
import { AuthModule } from "./auth/auth.module";
import { PrismaModule } from "./database/prisma.module";
import { ExpensesModule } from "./expenses/expenses.module";
import { HealthController } from "./health/health.controller";
import { HoldingsModule } from "./holdings/holdings.module";
import { LiabilitiesModule } from "./liabilities/liabilities.module";
import { PersonsModule } from "./persons/persons.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    AssetsModule,
    PersonsModule,
    LiabilitiesModule,
    ExpensesModule,
    HoldingsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
