import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, Matches, MaxLength } from "class-validator";

const MONEY_PATTERN = /^-?\d{1,16}(?:\.\d{1,4})?$/;
const QUANTITY_PATTERN = /^-?\d{1,16}(?:\.\d{1,8})?$/;

export class CreateHoldingDto {
  @ApiProperty({ example: "沪深300ETF" })
  @IsString()
  @MaxLength(200)
  name: string;

  @ApiProperty({ example: "4.1234", description: "Decimal string" })
  @Matches(MONEY_PATTERN)
  price: string;

  @ApiProperty({ example: "1000.00000000", description: "Decimal string" })
  @Matches(QUANTITY_PATTERN)
  quantity: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(4000)
  notes?: string;
}
