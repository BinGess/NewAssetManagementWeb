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
import { CreateHoldingDto } from "./dto/create-holding.dto";
import { UpdateHoldingDto } from "./dto/update-holding.dto";
import { HoldingsService } from "./holdings.service";

@ApiTags("asset holdings")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("assets/:assetId/holdings")
export class HoldingsController {
  constructor(private readonly holdings: HoldingsService) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Param("assetId", ParseUUIDPipe) assetId: string,
  ) {
    return this.holdings.findAll(user.id, assetId);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param("assetId", ParseUUIDPipe) assetId: string,
    @Body() input: CreateHoldingDto,
  ) {
    return this.holdings.create(user.id, assetId, input);
  }

  @Get(":id")
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param("assetId", ParseUUIDPipe) assetId: string,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.holdings.findOne(user.id, assetId, id);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("assetId", ParseUUIDPipe) assetId: string,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() input: UpdateHoldingDto,
  ) {
    return this.holdings.update(user.id, assetId, id, input);
  }

  @Delete(":id")
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param("assetId", ParseUUIDPipe) assetId: string,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return this.holdings.remove(user.id, assetId, id);
  }
}
