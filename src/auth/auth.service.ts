import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { hash } from "argon2";
import { createHash, randomBytes } from "node:crypto";
import { PrismaService } from "../database/prisma.service";

export interface RegisterInput {
  email: string;
  password: string;
  deviceName?: string;
}

export interface LoginInput {
  email: string;
  deviceName?: string;
}

// 无密码登录时用于填充非空 password_hash 字段的占位值，不会参与任何校验。
const PASSWORDLESS_PLACEHOLDER = "passwordless";

export interface AuthResult {
  user: { id: string; email: string };
  accessToken: string;
  refreshToken: string;
}

const DEFAULT_ASSET_TYPES = [
  ["AT1", "现金及活期"],
  ["AT2", "定期存款"],
  ["AT3", "货币基金"],
  ["AT4", "股票"],
  ["AT5", "基金"],
  ["AT6", "债券"],
  ["AT7", "房产"],
  ["AT8", "其他"],
] as const;

const DEFAULT_LIABILITY_TYPES = [
  ["LT1", "房贷"],
  ["LT2", "车贷"],
  ["LT3", "信用卡"],
  ["LT4", "个人贷款"],
  ["LT5", "其他"],
] as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const email = this.normalizeEmail(input.email);
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("Email is already registered");
    }

    const user = await this.createUser(email, await hash(input.password));
    return this.issueSession(user, input.deviceName);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const email = this.normalizeEmail(input.email);
    const user =
      (await this.prisma.user.findUnique({ where: { email } })) ??
      (await this.createUser(email, PASSWORDLESS_PLACEHOLDER));

    return this.issueSession(user, input.deviceName);
  }

  private async createUser(email: string, passwordHash: string) {
    return this.prisma.user.create({
      data: {
        email,
        passwordHash,
        assetTypes: {
          create: DEFAULT_ASSET_TYPES.map(([code, label], sortOrder) => ({
            code,
            label,
            sortOrder,
          })),
        },
        liabilityTypes: {
          create: DEFAULT_LIABILITY_TYPES.map(([code, label], sortOrder) => ({
            code,
            label,
            sortOrder,
          })),
        },
      },
    });
  }

  async refresh(refreshToken: string): Promise<AuthResult> {
    const session = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hashToken(refreshToken) },
      include: { user: true },
    });
    if (
      !session ||
      session.revokedAt ||
      session.expiresAt.getTime() <= Date.now()
    ) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    await this.prisma.refreshToken.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });
    return this.issueSession(session.user, session.deviceName ?? undefined);
  }

  async logout(refreshToken: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: this.hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private async issueSession(
    user: { id: string; email: string },
    deviceName?: string,
  ): Promise<AuthResult> {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email },
      {
        secret: this.config.getOrThrow<string>("JWT_ACCESS_SECRET"),
        expiresIn: "15m",
      },
    );
    const refreshToken = randomBytes(48).toString("base64url");
    const tokenHash = this.hashToken(refreshToken);
    const expiresAt = new Date();
    expiresAt.setUTCDate(expiresAt.getUTCDate() + 30);

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        deviceName: deviceName?.trim() || null,
        expiresAt,
      },
    });

    return {
      user: { id: user.id, email: user.email },
      accessToken,
      refreshToken,
    };
  }

  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }
}
