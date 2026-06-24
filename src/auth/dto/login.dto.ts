import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEmail, IsOptional, IsString, MaxLength } from "class-validator";

export class LoginDto {
  @ApiProperty({ example: "family@example.com" })
  @IsEmail()
  @MaxLength(320)
  email: string;

  @ApiProperty()
  @IsString()
  @MaxLength(200)
  password: string;

  @ApiPropertyOptional({ example: "Bob Android" })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  deviceName?: string;
}
