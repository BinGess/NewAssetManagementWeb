import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PrismaModule } from "../database/prisma.module";
import { PersonsController } from "./persons.controller";
import { PersonsService } from "./persons.service";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [PersonsController],
  providers: [PersonsService],
})
export class PersonsModule {}
