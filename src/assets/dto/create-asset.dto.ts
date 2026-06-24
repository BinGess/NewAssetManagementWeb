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

export class CreateAssetDto {
  @ApiProperty({ example: "家庭存款" })
  @IsString()
  @MaxLength(200)
  name: string;

  @ApiProperty({ format: "uuid" })
  @IsUUID()
  typeId: string;

  @ApiProperty({ example: "100000.2500", description: "Decimal string" })
  @Matches(DECIMAL_PATTERN)
  amount: string;

  @ApiProperty({ example: "CNY" })
  @IsISO4217CurrencyCode()
  currency: string;

  @ApiProperty({ example: "2026-06-22" })
  @Matches(DATE_PATTERN)
  valuationDate: string;

  @ApiPropertyOptional({ example: "0.02500000" })
  @IsOptional()
  @Matches(RATE_PATTERN)
  annualRate?: string;

  @ApiPropertyOptional({ example: "2026-01-01" })
  @IsOptional()
  @Matches(DATE_PATTERN)
  startDate?: string;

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
