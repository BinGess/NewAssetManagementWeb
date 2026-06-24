import { ApiProperty } from "@nestjs/swagger";
import { PartialType } from "@nestjs/swagger";
import { IsInt, Min } from "class-validator";
import { CreatePersonDto } from "./create-person.dto";

export class UpdatePersonDto extends PartialType(CreatePersonDto) {
  @ApiProperty({ description: "Version returned by the last read" })
  @IsInt()
  @Min(1)
  version: number;
}
