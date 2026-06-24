import { ApiProperty } from "@nestjs/swagger";
import { PartialType } from "@nestjs/swagger";
import { IsInt, Min } from "class-validator";
import { CreateHoldingDto } from "./create-holding.dto";

export class UpdateHoldingDto extends PartialType(CreateHoldingDto) {
  @ApiProperty({ description: "Version returned by the last read" })
  @IsInt()
  @Min(1)
  version: number;
}
