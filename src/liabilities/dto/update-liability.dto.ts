import { ApiProperty } from "@nestjs/swagger";
import { PartialType } from "@nestjs/swagger";
import { IsInt, Min } from "class-validator";
import { CreateLiabilityDto } from "./create-liability.dto";

export class UpdateLiabilityDto extends PartialType(CreateLiabilityDto) {
  @ApiProperty({ description: "Version returned by the last read" })
  @IsInt()
  @Min(1)
  version: number;
}
