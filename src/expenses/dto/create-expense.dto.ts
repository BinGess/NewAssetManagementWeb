import { ExpenseCycle } from "@prisma/client";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from "class-validator";

const DECIMAL_PATTERN = /^-?\d{1,16}(?:\.\d{1,4})?$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class CreateExpenseDto {
  @ApiProperty({ example: "生活费" })
  @IsString()
  @MaxLength(200)
  name: string;

  @ApiProperty({ example: "3000.0000", description: "Decimal string" })
  @Matches(DECIMAL_PATTERN)
  amount: string;

  @ApiProperty({ enum: ExpenseCycle, example: ExpenseCycle.MONTHLY })
  @IsEnum(ExpenseCycle)
  cycle: ExpenseCycle;

  @ApiProperty({ format: "uuid" })
  @IsUUID()
  personId: string;

  @ApiProperty({ example: "2026-06-23" })
  @Matches(DATE_PATTERN)
  date: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  notes?: string;
}
