import { ApiProperty } from "@nestjs/swagger";
import { PartialType } from "@nestjs/swagger";
import { IsInt, Min } from "class-validator";
import { CreateExpenseDto } from "./create-expense.dto";

export class UpdateExpenseDto extends PartialType(CreateExpenseDto) {
  @ApiProperty({ description: "Version returned by the last read" })
  @IsInt()
  @Min(1)
  version: number;
}
