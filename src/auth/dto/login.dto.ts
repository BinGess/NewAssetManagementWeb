import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEmail, IsOptional, IsString, MaxLength } from "class-validator";

export class LoginDto {
  @ApiProperty({
    example: "family@example.com",
    description: "账号（邮箱），作为唯一标识；不存在时会自动创建。",
  })
  @IsEmail()
  @MaxLength(320)
  email: string;

  @ApiPropertyOptional({
    description: "已废弃：无密码登录，无需提供。",
    deprecated: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  password?: string;

  @ApiPropertyOptional({ example: "Bob Android" })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  deviceName?: string;
}
