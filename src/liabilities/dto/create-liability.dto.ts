import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsISO4217CurrencyCode,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from "class-validator";

const DECIMAL_PATTERN = /^-?\d{1,16}(?:\.\d{1,4})?$/;
const RATE_PATTERN = /^-?\d{1,4}(?:\.\d{1,8})?$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class CreateLiabilityDto {
  @ApiProperty({ example: "房贷" })
  @IsString()
  @MaxLength(200)
  name: string;

  @ApiProperty({ format: "uuid" })
  @IsUUID()
  typeId: string;

  @ApiProperty({ example: "500000.0000", description: "Decimal string" })
  @Matches(DECIMAL_PATTERN)
  amount: string;

  @ApiPropertyOptional({ example: "0.04100000" })
  @IsOptional()
  @Matches(RATE_PATTERN)
  interestRate?: string;

  @ApiPropertyOptional({ example: "2050-01-01" })
  @IsOptional()
  @Matches(DATE_PATTERN)
  dueDate?: string;

  @ApiProperty({ example: "CNY" })
  @IsISO4217CurrencyCode()
  currency: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  notes?: string;

  @ApiPropertyOptional({ format: "uuid" })
  @IsOptional()
  @IsUUID()
  personId?: string;
}
