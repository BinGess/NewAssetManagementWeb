import { ConflictException, NotFoundException } from "@nestjs/common";
import { AssetsService } from "./assets.service";

describe("AssetsService", () => {
  const prisma: any = {
    assetType: { findFirst: jest.fn() },
    person: { findFirst: jest.fn() },
    asset: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      findUnique: jest.fn(),
    },
    assetChange: { create: jest.fn() },
    $transaction: jest.fn(async (callback: (client: unknown) => unknown) =>
      callback(prisma),
    ),
  };

  let service: AssetsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AssetsService(prisma as never);
  });

  it("lists only active assets owned by the authenticated user", async () => {
    prisma.asset.findMany.mockResolvedValue([]);

    await service.findAll("user-1");

    expect(prisma.asset.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", deletedAt: null },
      }),
    );
  });

  it("lists only active asset types owned by the authenticated user", async () => {
    prisma.assetType.findMany = jest.fn().mockResolvedValue([]);

    await service.findTypes("user-1");

    expect(prisma.assetType.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1", enabled: true, deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    });
  });

  it("creates an asset only with a type owned by the same user", async () => {
    prisma.assetType.findFirst.mockResolvedValue({ id: "type-1" });
    prisma.asset.create.mockImplementation(async ({ data }: any) => ({
      id: "asset-1",
      version: 1,
      ...data,
    }));

    await service.create("user-1", {
      name: "家庭存款",
      typeId: "type-1",
      amount: "100000.2500",
      currency: "CNY",
      valuationDate: "2026-06-22",
    });

    expect(prisma.assetType.findFirst).toHaveBeenCalledWith({
      where: { id: "type-1", userId: "user-1", deletedAt: null },
      select: { id: true },
    });
    expect(prisma.asset.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        name: "家庭存款",
        amount: "100000.2500",
      }),
    });
  });

  it("does not reveal an asset belonging to another user", async () => {
    prisma.asset.findFirst.mockResolvedValue(null);

    await expect(
      service.findOne("user-1", "asset-from-user-2"),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.asset.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "asset-from-user-2",
          userId: "user-1",
          deletedAt: null,
        },
      }),
    );
  });

  it("rejects an update based on an outdated version", async () => {
    prisma.asset.findFirst.mockResolvedValue({
      id: "asset-1",
      userId: "user-1",
      amount: "100.0000",
      version: 2,
    });

    await expect(
      service.update("user-1", "asset-1", {
        version: 1,
        amount: "200.0000",
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(prisma.asset.updateMany).not.toHaveBeenCalled();
  });

  it("soft deletes only an active asset owned by the authenticated user", async () => {
    prisma.asset.updateMany.mockResolvedValue({ count: 1 });

    await service.remove("user-1", "asset-1");

    expect(prisma.asset.updateMany).toHaveBeenCalledWith({
      where: { id: "asset-1", userId: "user-1", deletedAt: null },
      data: {
        deletedAt: expect.any(Date),
        version: { increment: 1 },
      },
    });
  });
});
