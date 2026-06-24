import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { HoldingsService } from "./holdings.service";

describe("HoldingsService", () => {
  const prisma: any = {
    asset: { findFirst: jest.fn() },
    assetHolding: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  let service: HoldingsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new HoldingsService(prisma as never);
  });

  it("lists only active holdings for an asset owned by the authenticated user", async () => {
    prisma.asset.findFirst.mockResolvedValue({ id: "asset-1" });
    prisma.assetHolding.findMany.mockResolvedValue([]);

    await service.findAll("user-1", "asset-1");

    expect(prisma.asset.findFirst).toHaveBeenCalledWith({
      where: { id: "asset-1", userId: "user-1", deletedAt: null },
      select: { id: true },
    });
    expect(prisma.assetHolding.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1", assetId: "asset-1", deletedAt: null },
      orderBy: [{ createdAt: "asc" }],
    });
  });

  it("creates a holding only under an asset owned by the same user", async () => {
    prisma.asset.findFirst.mockResolvedValue({ id: "asset-1" });
    prisma.assetHolding.create.mockResolvedValue({ id: "holding-1" });

    await service.create("user-1", "asset-1", {
      name: "沪深300ETF",
      price: "4.1234",
      quantity: "1000.00000000",
    });

    expect(prisma.assetHolding.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: "user-1",
        assetId: "asset-1",
        name: "沪深300ETF",
      }),
    });
  });

  it("rejects creating a holding under another user's asset", async () => {
    prisma.asset.findFirst.mockResolvedValue(null);

    await expect(
      service.create("user-1", "asset-from-user-2", {
        name: "基金",
        price: "1.0000",
        quantity: "10.00000000",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("does not reveal a holding belonging to another user", async () => {
    prisma.assetHolding.findFirst.mockResolvedValue(null);

    await expect(
      service.findOne("user-1", "asset-1", "holding-from-user-2"),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it("rejects an update based on an outdated version", async () => {
    prisma.asset.findFirst.mockResolvedValue({ id: "asset-1" });
    prisma.assetHolding.findFirst.mockResolvedValue({
      id: "holding-1",
      version: 2,
    });

    await expect(
      service.update("user-1", "asset-1", "holding-1", {
        version: 1,
        price: "2.0000",
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
