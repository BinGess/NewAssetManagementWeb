import { ApiProperty } from "@nestjs/swagger";
import { PartialType } from "@nestjs/swagger";
import { IsInt, Min } from "class-validator";
import { CreateAssetDto } from "./create-asset.dto";

export class UpdateAssetDto extends PartialType(CreateAssetDto) {
  @ApiProperty({ description: "Version returned by the last read" })
  @IsInt()
  @Min(1)
  version: number;
}
