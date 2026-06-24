import { ConflictException, UnauthorizedException } from "@nestjs/common";
import { verify } from "argon2";
import { AuthService } from "./auth.service";

describe("AuthService", () => {
  const storedTokens: Array<Record<string, unknown>> = [];
  const prisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(({ data }) => {
        storedTokens.push(data);
        return data;
      }),
      findUnique: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
  };
  const jwt = {
    signAsync: jest.fn(async ({ sub, email }) => `access:${sub}:${email}`),
  };
  const config = {
    getOrThrow: jest.fn((key: string) => {
      if (key === "JWT_ACCESS_SECRET") return "test-secret";
      throw new Error(`Unexpected config key: ${key}`);
    }),
  };

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    storedTokens.length = 0;
    service = new AuthService(prisma as never, jwt as never, config as never);
  });

  it("normalizes email and hashes the password during registration", async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockImplementation(async ({ data }) => ({
      id: "user-1",
      email: data.email,
      passwordHash: data.passwordHash,
    }));

    const result = await service.register({
      email: "  Family@Example.COM ",
      password: "correct horse battery staple",
      deviceName: "iPhone",
    });

    const created = prisma.user.create.mock.calls[0][0].data;
    expect(created.email).toBe("family@example.com");
    expect(created.passwordHash).not.toBe("correct horse battery staple");
    expect(created.assetTypes.create).toHaveLength(8);
    expect(created.liabilityTypes.create).toHaveLength(5);
    await expect(
      verify(created.passwordHash, "correct horse battery staple"),
    ).resolves.toBe(true);
    expect(result.user).toEqual({ id: "user-1", email: "family@example.com" });
    expect(result.accessToken).toBe("access:user-1:family@example.com");
    expect(result.refreshToken).toEqual(expect.any(String));
  });

  it("rejects registration when the normalized email already exists", async () => {
    prisma.user.findUnique.mockResolvedValue({ id: "existing" });

    await expect(
      service.register({
        email: " FAMILY@example.com ",
        password: "correct horse battery staple",
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: "family@example.com" },
    });
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it("rejects login with an invalid password", async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "family@example.com",
      passwordHash:
        "$argon2id$v=19$m=65536,t=3,p=4$aW52YWxpZA$JQWw6QOViBvSTOv1O0kDjqQj63+dyUH3hl6kn9JvvwY",
    });

    await expect(
      service.login({
        email: "family@example.com",
        password: "wrong password",
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("creates a different stored refresh token for every device login", async () => {
    const passwordHash = await import("argon2").then(({ hash }) =>
      hash("correct horse battery staple"),
    );
    prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      email: "family@example.com",
      passwordHash,
    });

    const first = await service.login({
      email: "family@example.com",
      password: "correct horse battery staple",
      deviceName: "Alice iPhone",
    });
    const second = await service.login({
      email: "family@example.com",
      password: "correct horse battery staple",
      deviceName: "Bob Android",
    });

    expect(first.refreshToken).not.toBe(second.refreshToken);
    expect(storedTokens).toHaveLength(2);
    expect(storedTokens[0].tokenHash).not.toBe(storedTokens[1].tokenHash);
    expect(storedTokens.map((token) => token.deviceName)).toEqual([
      "Alice iPhone",
      "Bob Android",
    ]);
    expect(storedTokens[0].tokenHash).not.toBe(first.refreshToken);
  });

  it("rotates a valid refresh token for one device", async () => {
    const rawToken = "valid-refresh-token";
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: "session-1",
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
      deviceName: "Family iPhone",
      user: { id: "user-1", email: "family@example.com" },
    });
    prisma.refreshToken.update.mockResolvedValue({});

    const result = await service.refresh(rawToken);

    expect(prisma.refreshToken.findUnique).toHaveBeenCalledWith({
      where: {
        tokenHash: expect.stringMatching(/^[a-f0-9]{64}$/),
      },
      include: { user: true },
    });
    expect(prisma.refreshToken.update).toHaveBeenCalledWith({
      where: { id: "session-1" },
      data: { revokedAt: expect.any(Date) },
    });
    expect(result.refreshToken).not.toBe(rawToken);
    expect(storedTokens[0].deviceName).toBe("Family iPhone");
  });

  it("revokes only the supplied device refresh token on logout", async () => {
    prisma.refreshToken.updateMany.mockResolvedValue({ count: 1 });

    await service.logout("one-device-token");

    expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({
      where: {
        tokenHash: expect.stringMatching(/^[a-f0-9]{64}$/),
        revokedAt: null,
      },
      data: { revokedAt: expect.any(Date) },
    });
  });
});
