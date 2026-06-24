import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../database/prisma.module";
import { HoldingsController } from "./holdings.controller";
import { HoldingsService } from "./holdings.service";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [HoldingsController],
  providers: [HoldingsService],
})
export class HoldingsModule {}
