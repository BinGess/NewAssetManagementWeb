import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { AuthenticatedUser, CurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CreateLiabilityDto } from "./dto/create-liability.dto";
import { UpdateLiabilityDto } from "./dto/update-liability.dto";
import { LiabilitiesService } from "./liabilities.service";

@ApiTags("liabilities")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("liabilities")
export class LiabilitiesController {
  constructor(private readonly liabilities: LiabilitiesService) {}

  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.liabilities.findAll(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateLiabilityDto,
  ) {
    return this.liabilities.create(user.id, input);
  }

  @Get("types")
  findTypes(@CurrentUser() user: AuthenticatedUser) {
    return this.liabilities.findTypes(user.id);
  }

  @Get(":id")
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.liabilities.findOne(user.id, id);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() input: UpdateLiabilityDto,
  ) {
    return this.liabilities.update(user.id, id, input);
  }

  @Delete(":id")
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.liabilities.remove(user.id, id);
  }
}
